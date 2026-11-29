'use client';

import { useEffect, useState } from 'react';
import { Award, BookOpen, ClipboardCheck, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { AssessmentPlayer } from '@/features/dashboard/assessment-player';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import {
  fetchLearningHistory,
  fetchStudentAssessments,
  fetchStudentCertificates,
  fetchStudentEnrollments,
  fetchStudentLessons,
  LearningHistoryPoint,
  StudentAssessmentSummary,
  StudentCertificateSummary,
  StudentCourseSummary,
  StudentLessonSummary,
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

export function StudentPortal() {
  const { session } = useSupabaseAuth();
  const [enrollments, setEnrollments] = useState<StudentCourseSummary[]>([]);
  const [lessons, setLessons] = useState<StudentLessonSummary[]>([]);
  const [assessments, setAssessments] = useState<StudentAssessmentSummary[]>([]);
  const [certificates, setCertificates] = useState<StudentCertificateSummary[]>([]);
  const [history, setHistory] = useState<LearningHistoryPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeAction, setActiveAction] = useState<{ title: string; detail: string } | null>(null);
  const [activeAssessment, setActiveAssessment] = useState<{ id: string; title: string } | null>(null);
  const userId = session?.user.id ?? 'current-user';

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [courseData, lessonData, assessmentData, certificateData, historyData] =
          await Promise.all([
            fetchStudentEnrollments(userId),
            fetchStudentLessons(userId),
            fetchStudentAssessments(userId),
            fetchStudentCertificates(userId),
            fetchLearningHistory(userId),
          ]);
        setEnrollments(courseData);
        setLessons(lessonData);
        setAssessments(assessmentData);
        setCertificates(certificateData);
        setHistory(historyData);
      } catch (err) {
        setError((err as Error)?.message ?? 'Unable to load student portal.');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [userId]);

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
      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>Active enrollments</CardTitle>
              <CardDescription>Continue learning with your current course roster.</CardDescription>
            </CardHeader>
            <div className="card-body pt-0">
              {loading ? (
                <p className="small text-muted">Loading course progress…</p>
              ) : (
                enrollments.map((course, index) => (
                  <div key={course.id} className="card tile mb-3">
                    <div className="card-body">
                      <div className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3">
                        <div className="d-flex align-items-center gap-3 min-w-0">
                          <span
                            className={`thumb cover--${['blue', 'pink', 'yellow', 'teal'][index % 4]}`}
                          >
                            <span
                              className={`sq sq--xs sq--${['blue', 'pink', 'yellow', 'teal'][index % 4]}`}
                            >
                              <BookOpen size={11} />
                            </span>
                          </span>
                          <div className="min-w-0">
                            <p className="fw-semibold text-strong mb-1">{course.title}</p>
                            <p className="small text-muted mb-0">{course.summary}</p>
                          </div>
                        </div>
                        <div className="d-flex align-items-center gap-2">
                          <Badge variant={course.status === 'active' ? 'success' : 'secondary'}>
                            {course.status}
                          </Badge>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setActiveAction({
                                title: course.title,
                                detail: `${course.summary} (${course.progress}% complete)`
                              });
                              document.getElementById('lessons')?.scrollIntoView({ behavior: 'smooth' });
                            }}
                          >
                            View course
                          </Button>
                        </div>
                      </div>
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
                ))
              )}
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
                  <p className="small text-muted mb-1">Weekly focus</p>
                  <p className="metric__value mt-0 mb-1">18h</p>
                  <p className="small text-muted mb-0">Time logged this week on active courses.</p>
                </div>
              </div>
              <div className="card tile mb-3">
                <div className="card-body p-3">
                  <p className="small text-muted mb-1">Recent streak</p>
                  <p className="metric__value mt-0 mb-1">6 days</p>
                  <p className="small text-muted mb-0">
                    Consistent learning streak across all courses.
                  </p>
                </div>
              </div>
              <div className="card tile">
                <div className="card-body p-3">
                  <p className="small text-muted mb-1">Certificate progress</p>
                  <p className="metric__value mt-0 mb-1">1 earned</p>
                  <p className="small text-muted mb-0">
                    Certificates completed for courses this term.
                  </p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <Card className="h-100" id="lessons">
            <CardHeader>
              <CardTitle>Lesson queue</CardTitle>
              <CardDescription>
                Jump into your next lessons and keep pace with your learning schedule.
              </CardDescription>
            </CardHeader>
            <div className="card-body pt-0">
              {lessons.map((lesson) => (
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
                        <span className="chip">{lesson.duration}</span>
                      </div>
                    </div>
                    <div className="mt-3 d-flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setActiveAction({
                            title: `Lesson: ${lesson.title}`,
                            detail: `${lesson.module} · ${lesson.course} (${lesson.duration})`
                          })
                        }
                      >
                        Continue lesson
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setActiveAction({
                            title: `Resources for ${lesson.title}`,
                            detail: `Course: ${lesson.course} · Module: ${lesson.module}`
                          })
                        }
                      >
                        View resources
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="col-lg-4">
          <Card className="h-100" id="assessments">
            <CardHeader>
              <CardTitle>Assessments</CardTitle>
              <CardDescription>
                Open assessments and upcoming due dates for your active coursework.
              </CardDescription>
            </CardHeader>
            <div className="card-body pt-0">
              {assessments.map((assessment) => (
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
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <Card className="h-100" id="certificates">
            <CardHeader>
              <CardTitle>Certificates</CardTitle>
              <CardDescription>
                Review your earned credentials and downloadable evidence of completion.
              </CardDescription>
            </CardHeader>
            <div className="card-body pt-0">
              {certificates.length === 0 ? (
                <p className="small text-muted">No certificates have been issued yet.</p>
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
                          <Badge
                            variant={certificate.status === 'issued' ? 'success' : 'secondary'}
                          >
                            {certificate.status}
                          </Badge>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              setActiveAction({
                                title: `Certificate: ${certificate.course}`,
                                detail: `Verification code: ${certificate.code} · Issued ${certificate.issuedAt}`
                              })
                            }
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
      </div>
      <Dialog
        open={Boolean(activeAssessment)}
        onOpenChange={(open) => {
          if (!open) setActiveAssessment(null);
        }}
        title={activeAssessment?.title ?? 'Assessment'}
      >
        {activeAssessment ? <AssessmentPlayer assessmentId={activeAssessment.id} userId={userId} /> : null}
      </Dialog>
    </div>
  );
}
