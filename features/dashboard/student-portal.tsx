'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Award, Bookmark, BookOpen, CheckCircle2, ClipboardCheck, ExternalLink, GraduationCap, Lock, PlayCircle, Printer, SearchX } from 'lucide-react';
import { EmptyState, SkeletonRows } from '@/components/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { QrCodeSvg } from '@/components/ui/qr-code-svg';
import { AssessmentPlayer } from '@/features/dashboard/assessment-player';
import { AttemptHistory } from '@/features/dashboard/attempt-history';
import { LessonComments } from '@/features/dashboard/lesson-comments';
import { LessonMaterials } from '@/features/dashboard/lesson-materials';
import { LessonNotesPanel } from '@/features/dashboard/lesson-notes-panel';
import { StudyStreakCard } from '@/features/dashboard/study-streak-card';
import { fetchLessonNotes, saveLessonNote } from '@/services/lessonNotesService';
import { LeaderboardCard } from '@/features/dashboard/leaderboard-card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import type { Course } from '@/database/schema';
import {
  enrollInCourse,
  fetchStudentPortalData,
  LearningHistoryPoint,
  StudentAssessmentSummary,
  StudentCertificateSummary,
  StudentCourseSummary,
  StudentLessonSummary,
  updateEnrollmentProgress
} from '@/services/studentPortalService';

function LearningHistoryBars({ data }: { data: LearningHistoryPoint[] }) {
  const maxValue = Math.max(...data.map((point) => point.value), 1);

  return (
    <div className="list-group list-group-flush">
      {data.map((point) => (
        <div className="list-group-item border-0 px-0" key={point.label}>
          <div className="d-flex align-items-center gap-3">
            <div className="text-muted small" style={{ minWidth: 90 }}>
              {point.label}
            </div>
            <div className="flex-grow-1">
              <div className="progress" style={{ height: 8 }}>
                <div
                  className="progress-bar bg-primary"
                  role="progressbar"
                  style={{ width: `${(point.value / maxValue) * 100}%` }}
                  aria-valuenow={point.value}
                  aria-valuemin={0}
                  aria-valuemax={maxValue}
                />
              </div>
            </div>
            <div
              className="text-end small fw-semibold text-strong tabular"
              style={{ minWidth: 60 }}
            >
              {point.value}h
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export type StudentSection = 'all' | 'enrollments' | 'lessons' | 'assessments' | 'certificates' | 'analytics';

export function StudentPortal({ section = 'all' }: { section?: StudentSection }) {
  const { session } = useSupabaseAuth();
  const [enrollments, setEnrollments] = useState<StudentCourseSummary[]>([]);
  const [availableCourses, setAvailableCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<StudentLessonSummary[]>([]);
  const [assessments, setAssessments] = useState<StudentAssessmentSummary[]>([]);
  const [certificates, setCertificates] = useState<StudentCertificateSummary[]>([]);
  const [history, setHistory] = useState<LearningHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [attemptRefreshKey, setAttemptRefreshKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<{ title: string; detail: string } | null>(null);
  const [activeCourse, setActiveCourse] = useState<StudentCourseSummary | null>(null);
  const [activeLesson, setActiveLesson] = useState<StudentLessonSummary | null>(null);
  const [activeAssessment, setActiveAssessment] = useState<{ id: string; title: string } | null>(null);
  const [activeCertificate, setActiveCertificate] = useState<StudentCertificateSummary | null>(null);
  const [courseSearch, setCourseSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [bookmarkedLessonIds, setBookmarkedLessonIds] = useState<string[]>([]);
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const userId = session?.user.id ?? 'current-user';

  const loadAll = useCallback(async () => {
    if (!session?.user.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [bundle, noteRows] = await Promise.all([
        fetchStudentPortalData(userId),
        fetchLessonNotes().catch(() => [])
      ]);
      setEnrollments(bundle.enrollments);
      setAvailableCourses(bundle.availableCourses);
      setLessons(bundle.lessons);
      setAssessments(bundle.assessments);
      setCertificates(bundle.certificates);
      setHistory(bundle.history);
      setBookmarkedLessonIds(noteRows.filter((n) => n.bookmarked).map((n) => n.lesson_id));
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to load student portal.');
    } finally {
      setLoading(false);
    }
  }, [session?.user.id, userId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleEnroll = async (course: Course) => {
    setBusyId(course.id);
    setError(null);
    try {
      await enrollInCourse(userId, course.id);
      setActiveAction({
        title: `Enrolled in ${course.title}`,
        detail: 'Course added to your active enrollments.'
      });
      await loadAll();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to enroll.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCompleteLesson = async (lesson: StudentLessonSummary) => {
    const enrollment = enrollments.find((e) => e.id === lesson.courseId);
    if (!enrollment?.enrollmentId) {
      setActiveLesson(null);
      return;
    }

    setBusyId(lesson.id);
    try {
      const nextProgress = Math.min(100, Math.max(enrollment.progress + 25, 50));
      await updateEnrollmentProgress(enrollment.enrollmentId, nextProgress, lesson.id);
      setActiveLesson(null);
      setActiveAction({
        title: `Completed: ${lesson.title}`,
        detail: `Course progress updated to ${nextProgress}%.`
      });
      await loadAll();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to update lesson progress.');
    } finally {
      setBusyId(null);
    }
  };

  const totalHours = history.reduce((sum, p) => sum + p.value, 0);

  return (
    <div className="mb-5" id="student-portal">
      {error ? (
        <div className="alert alert-danger mb-4" role="alert">
          {error}
        </div>
      ) : null}
      {activeAction ? (
        <div className="alert alert-info d-flex align-items-center justify-content-between gap-3 mb-4" role="status">
          <div>
            <strong className="d-block">{activeAction.title}</strong>
            <span className="small">{activeAction.detail}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setActiveAction(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}

      {section === 'all' || section === 'enrollments' ? (
        <div className="row g-4 mb-4">
          <div className="col-lg-8">
            <Card className="h-100">
              <CardHeader>
                <CardTitle>Active enrollments</CardTitle>
                <CardDescription>Continue learning with your current course roster.</CardDescription>
              </CardHeader>
              <div className="card-body pt-0">
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <Input
                    value={courseSearch}
                    onChange={(e) => setCourseSearch(e.target.value)}
                    placeholder="Search enrolled courses..."
                    aria-label="Search enrolled courses"
                    style={{ maxWidth: 260 }}
                  />
                  <div style={{ minWidth: 150 }}>
                    <Select
                      value={levelFilter}
                      onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)}
                      aria-label="Filter courses by level"
                    >
                      <option value="all">All levels</option>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </Select>
                  </div>
                </div>
                {loading ? (
                  <SkeletonRows count={3} />
                ) : enrollments.length === 0 ? (
                  <EmptyState
                    icon={BookOpen}
                    title="No enrolled courses yet"
                    description="Enroll in a published course below to start tracking your progress."
                  />
                ) : (() => {
                  const filteredEnrollments = enrollments.filter((course) => {
                    const matchesLevel = levelFilter === 'all' || course.level === levelFilter;
                    const q = courseSearch.trim().toLowerCase();
                    const matchesQuery =
                      !q ||
                      course.title.toLowerCase().includes(q) ||
                      course.summary.toLowerCase().includes(q);
                    return matchesLevel && matchesQuery;
                  });
                  if (filteredEnrollments.length === 0) {
                    return (
                      <EmptyState
                        icon={SearchX}
                        title="No courses match your filters"
                        description="Try adjusting your search query or level filter."
                        action={
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setCourseSearch('');
                              setLevelFilter('all');
                            }}
                          >
                            Clear filters
                          </Button>
                        }
                      />
                    );
                  }
                  return filteredEnrollments.map((course, index) => (
                    <div
                      key={course.id}
                      className={`card tile ${index < filteredEnrollments.length - 1 ? 'mb-3' : 'mb-0'}`}
                    >
                      <div className="card-body">
                        <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
                          <div className="d-flex align-items-center gap-3 min-w-0">
                            <span className={`thumb cover--${['blue', 'pink', 'yellow', 'teal'][index % 4]}`}>
                              <span className={`sq sq--xs sq--${['blue', 'pink', 'yellow', 'teal'][index % 4]}`}>
                                <BookOpen size={11} />
                              </span>
                            </span>
                            <div className="min-w-0">
                              <p className="fw-semibold text-strong mb-1">{course.title}</p>
                              <p className="small text-muted mb-0">{course.summary}</p>
                            </div>
                          </div>
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            {course.finalGrade !== null && course.finalGrade !== undefined ? (
                              <Badge variant={course.finalGrade >= 70 ? 'success' : 'warning'}>
                                Final: {course.finalGrade}% ({course.letterGrade})
                              </Badge>
                            ) : null}
                            <Badge variant={course.status === 'active' || course.status === 'completed' ? 'success' : 'secondary'}>
                              {course.status}
                            </Badge>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setActiveCourse(course)}
                            >
                              View course
                            </Button>
                          </div>
                        </div>
                        {course.gradeRemarks ? (
                          <p className="small text-muted mt-2 mb-0">
                            <strong>Instructor remarks:</strong> {course.gradeRemarks}
                          </p>
                        ) : null}
                        <div className="mt-3">
                          <div className="d-flex justify-content-between small mb-2">
                            <span className="text-muted">Progress</span>
                            <span className="fw-semibold text-strong tabular">
                              {course.progress}% complete
                            </span>
                          </div>
                          <div
                            className="progress"
                            style={{ height: 8 }}
                            role="progressbar"
                            aria-label={`${course.title} progress`}
                            aria-valuenow={course.progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                          >
                            <div className="progress-bar" style={{ width: `${course.progress}%` }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  ));
                })()}

                {availableCourses.length > 0 ? (
                  <div className="mt-4 pt-3 border-top">
                    <p className="small fw-semibold text-strong mb-2">Available published courses</p>
                    {availableCourses.map((course) => (
                      <div key={course.id} className="d-flex align-items-center justify-content-between gap-3 border rounded-3 p-3 mb-2">
                        <div className="min-w-0">
                          <p className="fw-semibold text-strong mb-0">{course.title}</p>
                          <p className="small text-muted mb-0 text-truncate">{course.summary || course.level}</p>
                        </div>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleEnroll(course)}
                          disabled={busyId === course.id}
                        >
                          {busyId === course.id ? 'Enrolling…' : 'Enroll'}
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : null}

                {enrollments.some((c) => c.finalGrade !== null && c.finalGrade !== undefined) ? (
                  <div className="mt-4 pt-3 border-top">
                    <p className="small fw-semibold text-strong mb-2 d-flex align-items-center gap-1">
                      <GraduationCap size={15} /> Official Final Grades
                    </p>
                    <div className="d-grid gap-2">
                      {enrollments
                        .filter((c) => c.finalGrade !== null && c.finalGrade !== undefined)
                        .map((c) => (
                          <div
                            key={`grade-${c.id}`}
                            className="d-flex flex-wrap align-items-center justify-content-between gap-2 rounded-3 border p-2 px-3"
                          >
                            <div>
                              <span className="small fw-semibold text-strong">{c.title}</span>
                              {c.gradeRemarks ? (
                                <p className="small text-muted mb-0">{c.gradeRemarks}</p>
                              ) : null}
                            </div>
                            <Badge variant={(c.finalGrade ?? 0) >= 70 ? 'success' : 'warning'}>
                              {c.finalGrade}% ({c.letterGrade})
                            </Badge>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : null}
              </div>
            </Card>
          </div>

          <div className="col-lg-4">
            <Card className="h-100">
              <CardHeader>
                <CardTitle>Learning dashboard</CardTitle>
                <CardDescription>
                  Key insights for your study habit and achievement pace.
                </CardDescription>
              </CardHeader>
              <div className="card-body pt-0">
                <div className="card tile mb-3">
                  <div className="card-body p-3">
                    <p className="small text-muted mb-1">Active enrollments</p>
                    <p className="metric__value mt-0 mb-1">{enrollments.length}</p>
                    <p className="small text-muted mb-0">Courses currently in your roster.</p>
                  </div>
                </div>
                <div className="card tile mb-3">
                  <div className="card-body p-3">
                    <p className="small text-muted mb-1">Study hours logged</p>
                    <p className="metric__value mt-0 mb-1">{totalHours}h</p>
                    <p className="small text-muted mb-0">Estimated activity across enrolled courses.</p>
                  </div>
                </div>
                <div className="card tile">
                  <div className="card-body p-3">
                    <p className="small text-muted mb-1">Certificate progress</p>
                    <p className="metric__value mt-0 mb-1">{certificates.length} earned</p>
                    <p className="small text-muted mb-0">
                      Certificates issued for completed courses.
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      ) : null}

      {section === 'all' || section === 'lessons' || section === 'assessments' ? (
        <div className="row g-4 mb-4">
          {section === 'all' || section === 'lessons' ? (
            <div className={section === 'all' ? 'col-lg-8' : 'col-12'}>
              <Card className="h-100" id="lessons">
                <CardHeader className="d-flex flex-row flex-wrap align-items-center justify-content-between gap-2">
                  <div>
                    <CardTitle>Lesson queue</CardTitle>
                    <CardDescription>
                      Jump into your next lessons and keep pace with your learning schedule.
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={bookmarkedOnly ? 'default' : 'secondary'}
                    onClick={() => setBookmarkedOnly((prev) => !prev)}
                  >
                    <Bookmark size={13} className="me-1" />
                    Bookmarked ({bookmarkedLessonIds.length})
                  </Button>
                </CardHeader>
                <div className="card-body pt-0">
                  {loading ? (
                    <SkeletonRows count={3} />
                  ) : lessons.filter((l) => !bookmarkedOnly || bookmarkedLessonIds.includes(l.id)).length === 0 ? (
                    <EmptyState
                      icon={bookmarkedOnly ? Bookmark : PlayCircle}
                      title={bookmarkedOnly ? 'No bookmarked lessons yet' : 'No lessons available yet'}
                      description={
                        bookmarkedOnly
                          ? 'Bookmark a lesson to pin it here for quick exam review.'
                          : 'Lessons will appear once published by your instructor.'
                      }
                      action={
                        bookmarkedOnly ? (
                          <Button type="button" size="sm" variant="secondary" onClick={() => setBookmarkedOnly(false)}>
                            Show all lessons
                          </Button>
                        ) : undefined
                      }
                    />
                  ) : (
                    lessons
                      .filter((l) => !bookmarkedOnly || bookmarkedLessonIds.includes(l.id))
                      .map((lesson) => {
                        const isBookmarked = bookmarkedLessonIds.includes(lesson.id);
                        return (
                      <div key={lesson.id} className="card tile mb-3">
                        <div className="card-body">
                          <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
                            <div className="d-flex align-items-start gap-3">
                              <span className="sq sq--orange mt-1">
                                <PlayCircle size={14} />
                              </span>
                              <div>
                                <p className="fw-semibold text-strong mb-1">{lesson.title}</p>
                                <p className="small text-muted mb-0">
                                  {lesson.module} · {lesson.course}
                                </p>
                              </div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              {!lesson.unlocked ? (
                                <Badge variant="warning">
                                  <Lock size={11} className="me-1" /> Locked
                                </Badge>
                              ) : (
                                <Badge
                                  variant={
                                    lesson.status === 'completed'
                                      ? 'success'
                                      : lesson.status === 'in progress'
                                        ? 'warning'
                                        : 'secondary'
                                  }
                                >
                                  {lesson.status}
                                </Badge>
                              )}
                              <span className="chip">{lesson.duration}</span>
                              <Button
                                type="button"
                                size="sm"
                                variant={isBookmarked ? 'default' : 'ghost'}
                                aria-label={isBookmarked ? `Remove bookmark for ${lesson.title}` : `Bookmark ${lesson.title}`}
                                onClick={async () => {
                                  const next = !isBookmarked;
                                  setBookmarkedLessonIds((prev) =>
                                    next ? [...prev, lesson.id] : prev.filter((id) => id !== lesson.id)
                                  );
                                  await saveLessonNote({ lesson_id: lesson.id, bookmarked: next }).catch(() => {});
                                }}
                              >
                                <Bookmark size={14} />
                              </Button>
                            </div>
                          </div>
                          {!lesson.unlocked && lesson.lockReason ? (
                            <p className="small text-warning mt-2 mb-0 d-flex align-items-center gap-1">
                              <Lock size={13} /> {lesson.lockReason}
                            </p>
                          ) : null}
                          <div className="mt-3 d-flex flex-wrap gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled={!lesson.unlocked}
                              onClick={() => setActiveLesson(lesson)}
                            >
                              {!lesson.unlocked ? (
                                <>
                                  <Lock size={13} className="me-1" /> Locked
                                </>
                              ) : (
                                'Continue lesson'
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                setActiveAction({
                                  title: `Resources for ${lesson.title}`,
                                  detail: `Course: ${lesson.course} · Module: ${lesson.module} · Duration: ${lesson.duration}`
                                })
                              }
                            >
                              View resources
                            </Button>
                          </div>
                        </div>
                      </div>
                      );
                    })
                  )}
                </div>
              </Card>
            </div>
          ) : null}

          {section === 'all' || section === 'assessments' ? (
            <div className={section === 'all' ? 'col-lg-4' : 'col-12'}>
              <Card className="h-100" id="assessments">
                <CardHeader>
                  <CardTitle>Assessments</CardTitle>
                  <CardDescription>
                    Open assessments and upcoming due dates for your active coursework.
                  </CardDescription>
                </CardHeader>
                <div className="card-body pt-0">
                  {loading ? (
                    <SkeletonRows count={3} />
                  ) : assessments.length === 0 ? (
                    <EmptyState
                      icon={ClipboardCheck}
                      title="No published assessments"
                      description="Upcoming quizzes and assignments will appear here once published."
                    />
                  ) : (
                    assessments.map((assessment) => (
                      <div key={assessment.id} className="card tile mb-3">
                        <div className="card-body">
                          <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
                            <div className="d-flex align-items-start gap-3">
                              <span className="sq sq--yellow mt-1">
                                <ClipboardCheck size={14} />
                              </span>
                              <div>
                                <p className="fw-semibold text-strong mb-1">{assessment.title}</p>
                                <p className="small text-muted mb-0">
                                  {assessment.course} · {assessment.type}
                                  {assessment.score !== null && assessment.score !== undefined
                                    ? ` · Score: ${assessment.score}`
                                    : ''}
                                </p>
                              </div>
                            </div>
                            <Badge variant={assessment.status === 'pending' ? 'warning' : 'success'}>
                              {assessment.status}
                            </Badge>
                          </div>
                          <div className="mt-3 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3 small text-muted">
                            <span>Due {assessment.dueDate}</span>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setActiveAssessment({ id: assessment.id, title: assessment.title })}
                            >
                              Open assessment
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}

      {section === 'all' || section === 'assessments' ? (
        <AttemptHistory userId={userId} refreshKey={attemptRefreshKey} />
      ) : null}

      {section === 'analytics' ? (
        <div className="row g-4 align-items-stretch mt-1">
          <div className="col-lg-7 d-flex flex-column">
            <StudyStreakCard history={history} className="h-100 mb-0" />
          </div>
          <div className="col-lg-5 d-flex flex-column">
            <LeaderboardCard currentUserId={userId} className="h-100 mt-0" />
          </div>
        </div>
      ) : null}

      {section === 'all' ? <StudyStreakCard history={history} /> : null}

      {section === 'all' || section === 'certificates' ? (
        <div className="row g-4">
          {section === 'all' || section === 'certificates' ? (
            <div className={section === 'all' ? 'col-lg-7' : 'col-12'}>
              <Card className="h-100" id="certificates">
                <CardHeader>
                  <CardTitle>Certificates</CardTitle>
                  <CardDescription>
                    Review your earned credentials and downloadable evidence of completion.
                  </CardDescription>
                </CardHeader>
                <div className="card-body pt-0">
                  {loading ? (
                    <SkeletonRows count={2} />
                  ) : certificates.length === 0 ? (
                    <EmptyState
                      icon={Award}
                      title="No certificates earned yet"
                      description="Complete a course (100% progress) to unlock a verifiable certificate."
                    />
                  ) : (
                    certificates.map((certificate) => (
                      <div key={certificate.id} className="card tile mb-3">
                        <div className="card-body">
                          <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
                            <div className="d-flex align-items-start gap-3">
                              <span className="sq sq--pink mt-1">
                                <Award size={14} />
                              </span>
                              <div>
                                <p className="fw-semibold text-strong mb-1">{certificate.course}</p>
                                <p className="small text-muted mb-0">
                                  Issued on {certificate.issuedAt}
                                </p>
                              </div>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <Badge variant={certificate.status === 'issued' ? 'success' : 'secondary'}>
                                {certificate.status}
                              </Badge>
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => setActiveCertificate(certificate)}
                              >
                                View certificate
                              </Button>
                            </div>
                          </div>
                          <p className="small text-muted mb-0">Code: {certificate.code}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          ) : null}

          {section === 'all' ? (
            <div className="col-lg-5">
              <Card className="h-100" id="analytics">
                <CardHeader>
                  <CardTitle>Learning history</CardTitle>
                  <CardDescription>Track study time and activity across recent weeks.</CardDescription>
                </CardHeader>
                <div className="card-body pt-0">
                  <LearningHistoryBars data={history} />
                </div>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}

      {section === 'all' ? <LeaderboardCard currentUserId={userId} /> : null}

      <Dialog
        open={Boolean(activeAssessment)}
        onOpenChange={(open) => {
          if (!open) setActiveAssessment(null);
        }}
        title={activeAssessment?.title ?? 'Assessment'}
      >
        {activeAssessment ? (
          <AssessmentPlayer
            assessmentId={activeAssessment.id}
            userId={userId}
            onSubmitted={() => {
              setAttemptRefreshKey((k) => k + 1);
              loadAll();
            }}
          />
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(activeCourse)}
        onOpenChange={(open) => {
          if (!open) setActiveCourse(null);
        }}
        title={activeCourse?.title ?? 'Course'}
      >
        {activeCourse ? (
          <div className="d-grid gap-3">
            <p className="text-muted mb-0">{activeCourse.summary}</p>
            <div className="d-flex align-items-center gap-2">
              <Badge variant="secondary">Level: {activeCourse.level}</Badge>
              <Badge variant="success">{activeCourse.progress}% complete</Badge>
            </div>
            <div>
              <p className="small fw-semibold text-strong mb-2">Lessons in this course</p>
              {lessons.filter((l) => l.courseId === activeCourse.id).length === 0 ? (
                <p className="small text-muted mb-0">No lessons published for this course yet.</p>
              ) : (
                lessons
                  .filter((l) => l.courseId === activeCourse.id)
                  .map((l) => (
                    <div key={l.id} className="d-flex align-items-center justify-content-between border rounded-3 p-2 px-3 mb-2 gap-2">
                      <div className="min-w-0">
                        <p className="small fw-semibold mb-0 d-flex align-items-center gap-1">
                          {!l.unlocked ? <Lock size={12} className="text-warning flex-shrink-0" /> : null}
                          <span className="text-truncate">{l.title}</span>
                        </p>
                        <p className="text-muted mb-0" style={{ fontSize: '0.75rem' }}>
                          {l.module} · {l.duration}
                          {!l.unlocked && l.lockReason ? ` · ${l.lockReason}` : ''}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={!l.unlocked}
                        onClick={() => {
                          setActiveCourse(null);
                          setActiveLesson(l);
                        }}
                      >
                        {!l.unlocked ? 'Locked' : 'Open'}
                      </Button>
                    </div>
                  ))
              )}
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(activeLesson)}
        onOpenChange={(open) => {
          if (!open) setActiveLesson(null);
        }}
        title={activeLesson?.title ?? 'Lesson'}
      >
        {activeLesson ? (
          <div className="d-grid gap-3">
            <p className="small text-muted mb-0">
              {activeLesson.course} · {activeLesson.module} · {activeLesson.duration}
            </p>
            <div className="rounded-3 border p-3 bg-light-subtle">
              <p className="mb-0">{activeLesson.body}</p>
              {activeLesson.sourceUrl ? (
                <div className="mt-2 pt-2 border-top">
                  <a
                    href={activeLesson.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="small fw-semibold text-decoration-none"
                  >
                    Open attached lesson resource ↗
                  </a>
                </div>
              ) : null}
            </div>
            <LessonMaterials lessonId={activeLesson.id} canEdit={false} />
            <LessonNotesPanel
              lessonId={activeLesson.id}
              onSaved={(bookmarked) =>
                setBookmarkedLessonIds((prev) =>
                  bookmarked
                    ? Array.from(new Set([...prev, activeLesson.id]))
                    : prev.filter((id) => id !== activeLesson.id)
                )
              }
            />
            <LessonComments lessonId={activeLesson.id} currentUserId={userId} />
            <div className="d-flex justify-content-end gap-2">
              <Button variant="ghost" onClick={() => setActiveLesson(null)}>
                Close
              </Button>
              <Button
                onClick={() => handleCompleteLesson(activeLesson)}
                disabled={busyId === activeLesson.id}
              >
                <CheckCircle2 size={15} className="me-1" />
                {busyId === activeLesson.id ? 'Updating…' : 'Mark complete'}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(activeCertificate)}
        onOpenChange={(open) => {
          if (!open) setActiveCertificate(null);
        }}
        title="Certificate of Completion"
      >
        {activeCertificate ? (
          <div className="d-grid gap-3">
            <div className="cert-printable rounded-4 border p-4 text-center bg-body position-relative">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="small fw-bold text-uppercase text-primary" style={{ letterSpacing: '0.08em' }}>
                  STEAM-CCW Academy
                </span>
                <Badge variant="success">Verified Credential</Badge>
              </div>
              <Award size={44} className="text-primary mb-2" />
              <p className="small text-muted mb-1">This certifies that</p>
              <h3 className="h4 fw-bold text-strong mb-2">
                {`${session?.user?.user_metadata?.first_name ?? ''} ${session?.user?.user_metadata?.last_name ?? ''}`.trim() ||
                  session?.user?.email ||
                  'Learner'}
              </h3>
              <p className="small text-muted mb-1">has successfully completed</p>
              <h4 className="h5 fw-bold text-primary mb-3">{activeCertificate.course}</h4>

              <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3 pt-3 border-top text-start">
                <div>
                  <p className="small text-muted mb-1">Issued on {activeCertificate.issuedAt}</p>
                  <Badge variant="secondary">Code: {activeCertificate.code}</Badge>
                </div>
                <div className="text-center">
                  <QrCodeSvg
                    value={`${typeof window !== 'undefined' ? window.location.origin : ''}/verify?code=${encodeURIComponent(activeCertificate.code)}`}
                    size={88}
                  />
                  <span className="d-block text-muted mt-1" style={{ fontSize: '0.68rem' }}>
                    Scan to verify
                  </span>
                </div>
              </div>
            </div>

            <div className="d-flex flex-wrap justify-content-end gap-2 no-print">
              <Link
                href={`/verify?code=${encodeURIComponent(activeCertificate.code)}`}
                className="btn btn-outline-secondary btn-sm"
              >
                <ExternalLink size={14} className="me-1" /> Open verification page
              </Link>
              <Button size="sm" onClick={() => window.print()}>
                <Printer size={14} className="me-1" /> Print / Save PDF
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setActiveCertificate(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}
