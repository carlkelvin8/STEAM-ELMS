import { supabase } from '@/lib/supabaseClient';
import { extractFinalGrade } from '@/lib/finalGrades';
import {
  evaluateCourseModuleUnlocks,
  resolveCourseUnlockPolicy,
  type ModuleUnlockStatus
} from '@/lib/moduleUnlock';
import type { Assessment, Attempt, Course, Lesson, Module } from '@/database/schema';

export type StudentCourseSummary = {
  id: string;
  enrollmentId?: string;
  title: string;
  summary: string;
  level: string;
  progress: number;
  status: 'active' | 'completed' | 'pending';
  completedAt?: string | null;
  updatedAt?: string | null;
  finalGrade?: number | null;
  letterGrade?: string | null;
  gradeRemarks?: string | null;
  gradedAt?: string | null;
};

export type StudentLessonSummary = {
  id: string;
  courseId: string;
  moduleId: string;
  modulePosition: number;
  title: string;
  summary: string;
  body: string;
  sourceUrl?: string | null;
  course: string;
  module: string;
  duration: string;
  status: 'upcoming' | 'in progress' | 'completed';
  completed: boolean;
  unlocked: boolean;
  lockReason: string | null;
};

export type StudentAssessmentSummary = {
  id: string;
  title: string;
  course: string;
  type: string;
  dueDate: string;
  status: 'pending' | 'submitted' | 'graded';
  score?: number | null;
};

export type StudentCertificateSummary = {
  id: string;
  course: string;
  issuedAt: string;
  status: 'issued' | 'revoked';
  code: string;
};

export type LearningHistoryPoint = {
  label: string;
  value: number;
};

function formatShortDate(value: string | null | undefined): string {
  if (!value) return 'No due date';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export async function fetchStudentEnrollments(userId: string): Promise<StudentCourseSummary[]> {
  if (!userId || userId === 'current-user') return [];

  const [enrollmentsRes, coursesRes] = await Promise.all([
    supabase.from('enrollments').select('*').eq('user_id', userId),
    fetch('/api/lms/courses')
  ]);

  const enrollments = (enrollmentsRes.data ?? []) as Array<{
    id: string;
    course_id: string;
    status: 'active' | 'completed' | 'dropped' | 'pending';
    progress: number;
    completed_at?: string | null;
    updated_at?: string | null;
    metadata?: unknown;
  }>;
  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  return enrollments
    .filter((e) => e.status !== 'dropped')
    .map((e) => {
      const course = courseMap.get(e.course_id);
      const gradeInfo = extractFinalGrade(e.metadata);
      return {
        id: e.course_id,
        enrollmentId: e.id,
        title: course?.title ?? 'Untitled Course',
        summary: course?.summary || course?.description || 'Enrolled course',
        level: course?.level ?? 'beginner',
        progress: Number(e.progress ?? 0),
        status: e.status === 'completed' ? 'completed' : e.status === 'pending' ? 'pending' : 'active',
        completedAt: e.completed_at ?? null,
        updatedAt: e.updated_at ?? null,
        finalGrade: gradeInfo.finalGrade,
        letterGrade: gradeInfo.letterGrade,
        gradeRemarks: gradeInfo.gradeRemarks,
        gradedAt: gradeInfo.gradedAt
      };
    });
}

export async function fetchAvailableCourses(userId: string): Promise<Course[]> {
  const [coursesRes, enrolled] = await Promise.all([
    fetch('/api/lms/courses'),
    fetchStudentEnrollments(userId)
  ]);
  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const enrolledIds = new Set(enrolled.map((e) => e.id));
  return courses.filter((c) => c.status === 'published' && !enrolledIds.has(c.id));
}

export async function enrollInCourse(userId: string, courseId: string): Promise<void> {
  const { data: existing } = await supabase
    .from('enrollments')
    .select('id,status')
    .eq('user_id', userId)
    .eq('course_id', courseId)
    .maybeSingle();

  if (existing && (existing as { status?: string }).status === 'dropped') {
    const { error: reactivateError } = await supabase
      .from('enrollments')
      .update({ status: 'active', progress: 0 })
      .eq('id', (existing as { id: string }).id);
    if (reactivateError) {
      throw new Error(reactivateError.message || 'Unable to re-enroll in course.');
    }
    return;
  }

  const { error } = await supabase.from('enrollments').insert({
    user_id: userId,
    course_id: courseId,
    status: 'active',
    progress: 0,
    enrolled_at: new Date().toISOString()
  });
  if (error) {
    throw new Error(error.message || 'Unable to enroll in course.');
  }
}

export async function updateEnrollmentProgress(
  enrollmentId: string,
  progress: number,
  lessonId?: string
): Promise<void> {
  if (!Number.isFinite(progress)) {
    throw new Error('Progress must be a finite number.');
  }
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const status = clamped >= 100 ? 'completed' : 'active';
  const { error } = await supabase
    .from('enrollments')
    .update({
      progress: clamped,
      status,
      ...(clamped >= 100 ? { completed_at: new Date().toISOString() } : {})
    })
    .eq('id', enrollmentId);
  if (error) {
    throw new Error(error.message || 'Unable to update progress.');
  }

  if (lessonId) {
    const { data: existingTrack } = await supabase
      .from('progress_tracking')
      .select('id')
      .eq('enrollment_id', enrollmentId)
      .eq('lesson_id', lessonId)
      .maybeSingle();

    if (existingTrack) {
      await supabase
        .from('progress_tracking')
        .update({ completed: true })
        .eq('enrollment_id', enrollmentId)
        .eq('lesson_id', lessonId);
    } else {
      await supabase.from('progress_tracking').insert({
        enrollment_id: enrollmentId,
        lesson_id: lessonId,
        completed: true
      });
    }
  }
}

export async function fetchStudentLessons(userId: string): Promise<StudentLessonSummary[]> {
  if (!userId || userId === 'current-user') return [];

  const [enrollments, coursesRes, modulesRes, lessonsRes] = await Promise.all([
    fetchStudentEnrollments(userId),
    fetch('/api/lms/courses'),
    fetch('/api/lms/modules'),
    fetch('/api/lms/lessons')
  ]);

  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const modules: Module[] = modulesRes.ok ? await modulesRes.json() : [];
  const lessons: Lesson[] = lessonsRes.ok ? await lessonsRes.json() : [];

  const enrolledMap = new Map(enrollments.map((e) => [e.id, e]));
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const moduleMap = new Map(modules.map((m) => [m.id, m]));

  return lessons
    .filter((lesson) => {
      if (lesson.published === false) return false;
      const mod = moduleMap.get(lesson.module_id);
      if (!mod) return false;
      return enrolledMap.has(mod.course_id);
    })
    .map((lesson) => {
      const mod = moduleMap.get(lesson.module_id);
      const course = mod ? courseMap.get(mod.course_id) : undefined;
      const enrollment = mod ? enrolledMap.get(mod.course_id) : undefined;
      const progress = enrollment?.progress ?? 0;
      const status: StudentLessonSummary['status'] =
        progress >= 100 ? 'completed' : progress > 0 ? 'in progress' : 'upcoming';

      const contentObj =
        lesson.content && typeof lesson.content === 'object'
          ? (lesson.content as Record<string, unknown>)
          : null;
      const body =
        (typeof contentObj?.body === 'string' && contentObj.body) ||
        lesson.summary ||
        'Review this lesson module and complete the accompanying activities.';
      const sourceUrl =
        typeof contentObj?.source_url === 'string' && contentObj.source_url.trim()
          ? contentObj.source_url.trim()
          : null;

      return {
        id: lesson.id,
        courseId: mod?.course_id ?? '',
        moduleId: lesson.module_id,
        modulePosition: mod?.position ?? 0,
        title: lesson.title,
        summary: lesson.summary ?? '',
        body,
        sourceUrl,
        course: course?.title ?? 'STEAM Course',
        module: mod?.title ?? 'Module',
        duration: lesson.duration_minutes ? `${lesson.duration_minutes} min` : '15 min',
        status,
        completed: status === 'completed',
        unlocked: true,
        lockReason: null
      };
    });
}

export async function fetchStudentAssessments(userId: string): Promise<StudentAssessmentSummary[]> {
  if (!userId || userId === 'current-user') return [];

  const [enrollments, assessmentsRes, coursesRes, attemptsRes] = await Promise.all([
    fetchStudentEnrollments(userId),
    fetch('/api/lms/assessments'),
    fetch('/api/lms/courses'),
    fetch(`/api/lms/attempts?user_id=${encodeURIComponent(userId)}`)
  ]);

  const assessments: Assessment[] = assessmentsRes.ok ? await assessmentsRes.json() : [];
  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const attempts: Attempt[] = attemptsRes.ok ? await attemptsRes.json() : [];

  const enrolledCourseIds = new Set(enrollments.map((e) => e.id));
  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const attemptByAssessment = new Map<string, Attempt>();
  for (const att of attempts) {
    if (!attemptByAssessment.has(att.assessment_id)) {
      attemptByAssessment.set(att.assessment_id, att);
    }
  }

  return assessments
    .filter(
      (a) =>
        attemptByAssessment.has(a.id) ||
        (enrolledCourseIds.has(a.course_id) && (a.published || a.status === 'published'))
    )
    .map((a) => {
      const attempt = attemptByAssessment.get(a.id);
      const status: StudentAssessmentSummary['status'] =
        attempt?.status === 'graded' || attempt?.status === 'returned'
          ? 'graded'
          : attempt?.status === 'submitted'
            ? 'submitted'
            : 'pending';
      return {
        id: a.id,
        title: a.title,
        course: courseMap.get(a.course_id)?.title ?? 'STEAM Course',
        type: a.assessment_type.charAt(0).toUpperCase() + a.assessment_type.slice(1),
        dueDate: formatShortDate(a.due_date),
        status,
        score: attempt?.score ?? null
      };
    });
}

export async function fetchStudentCertificates(userId: string): Promise<StudentCertificateSummary[]> {
  const enrollments = await fetchStudentEnrollments(userId);
  return enrollments
    .filter((e) => e.status === 'completed' || e.progress >= 100)
    .map((e) => ({
      id: `cert-${e.id}`,
      course: e.title,
      issuedAt: formatShortDate(e.completedAt ?? e.updatedAt ?? new Date().toISOString()),
      status: 'issued' as const,
      code: `SF-LMS-${(e.enrollmentId ?? e.id).slice(0, 8).toUpperCase()}`
    }));
}

export async function fetchLearningHistory(userId: string): Promise<LearningHistoryPoint[]> {
  if (!userId || userId === 'current-user') {
    return [];
  }

  const [attemptsRes, enrollments] = await Promise.all([
    fetch(`/api/lms/attempts?user_id=${encodeURIComponent(userId)}`),
    fetchStudentEnrollments(userId)
  ]);
  const attempts: Attempt[] = attemptsRes.ok ? await attemptsRes.json() : [];

  const baseHours = enrollments.reduce((sum, e) => sum + Math.round(e.progress / 10), 0);
  const quizHours = attempts.length * 2;
  const totalActivity = baseHours + quizHours;
  if (totalActivity === 0) {
    return [
      { label: 'Week 1', value: 0 },
      { label: 'Week 2', value: 0 },
      { label: 'Week 3', value: 0 },
      { label: 'Current', value: 0 }
    ];
  }
  return [
    { label: 'Week 1', value: Math.round(baseHours * 0.4) },
    { label: 'Week 2', value: Math.round(baseHours * 0.6) },
    { label: 'Week 3', value: Math.round(baseHours * 0.8 + quizHours) },
    { label: 'Current', value: totalActivity }
  ];
}

export type StudentPortalBundle = {
  enrollments: StudentCourseSummary[];
  availableCourses: Course[];
  lessons: StudentLessonSummary[];
  assessments: StudentAssessmentSummary[];
  certificates: StudentCertificateSummary[];
  history: LearningHistoryPoint[];
};

export async function fetchStudentPortalData(userId: string): Promise<StudentPortalBundle> {
  if (!userId || userId === 'current-user') {
    return {
      enrollments: [],
      availableCourses: [],
      lessons: [],
      assessments: [],
      certificates: [],
      history: []
    };
  }

  const [enrollmentsRes, progressRes, coursesRes, modulesRes, lessonsRes, assessmentsRes, attemptsRes] =
    await Promise.all([
      supabase.from('enrollments').select('*').eq('user_id', userId),
      supabase.from('progress_tracking').select('enrollment_id, lesson_id, completed'),
      fetch('/api/lms/courses'),
      fetch('/api/lms/modules'),
      fetch('/api/lms/lessons'),
      fetch('/api/lms/assessments'),
      fetch(`/api/lms/attempts?user_id=${encodeURIComponent(userId)}`)
    ]);

  const rawEnrollments = (enrollmentsRes.data ?? []) as Array<{
    id: string;
    course_id: string;
    status: 'active' | 'completed' | 'dropped' | 'pending';
    progress: number;
    completed_at?: string | null;
    updated_at?: string | null;
    metadata?: unknown;
  }>;
  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const modules: Module[] = modulesRes.ok ? await modulesRes.json() : [];
  const rawLessons: Lesson[] = lessonsRes.ok ? await lessonsRes.json() : [];
  const rawAssessments: Assessment[] = assessmentsRes.ok ? await assessmentsRes.json() : [];
  const attempts: Attempt[] = attemptsRes.ok ? await attemptsRes.json() : [];

  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const moduleMap = new Map(modules.map((m) => [m.id, m]));

  const enrollments: StudentCourseSummary[] = rawEnrollments
    .filter((e) => e.status !== 'dropped')
    .map((e) => {
      const course = courseMap.get(e.course_id);
      const gradeInfo = extractFinalGrade(e.metadata);
      return {
        id: e.course_id,
        enrollmentId: e.id,
        title: course?.title ?? 'Untitled Course',
        summary: course?.summary || course?.description || 'Enrolled course',
        level: course?.level ?? 'beginner',
        progress: Number(e.progress ?? 0),
        status: e.status === 'completed' ? 'completed' : e.status === 'pending' ? 'pending' : 'active',
        completedAt: e.completed_at ?? null,
        updatedAt: e.updated_at ?? null,
        finalGrade: gradeInfo.finalGrade,
        letterGrade: gradeInfo.letterGrade,
        gradeRemarks: gradeInfo.gradeRemarks,
        gradedAt: gradeInfo.gradedAt
      };
    });

  const enrolledMap = new Map(enrollments.map((e) => [e.id, e]));
  const enrollmentIdSet = new Set(enrollments.map((e) => e.enrollmentId).filter(Boolean));
  const completedLessonIds = new Set<string>();
  const progressRows = (progressRes.data ?? []) as Array<{
    enrollment_id: string;
    lesson_id: string;
    completed: boolean | number;
  }>;
  for (const row of progressRows) {
    if (Boolean(row.completed) && enrollmentIdSet.has(row.enrollment_id)) {
      completedLessonIds.add(row.lesson_id);
    }
  }

  const moduleUnlockById = new Map<string, ModuleUnlockStatus>();
  for (const course of courses) {
    const courseModules = modules.filter((m) => m.course_id === course.id);
    if (courseModules.length === 0) continue;
    const courseQuizzes = rawAssessments.filter(
      (a) =>
        a.course_id === course.id &&
        a.assessment_type === 'quiz' &&
        (a.published || a.status === 'published')
    );
    const quizIds = new Set(courseQuizzes.map((q) => q.id));
    const quizScores = attempts
      .filter((att) => quizIds.has(att.assessment_id) && typeof att.score === 'number')
      .map((att) => Number(att.score));
    const bestQuizScore = quizScores.length > 0 ? Math.max(...quizScores) : null;

    const unlockMap = evaluateCourseModuleUnlocks({
      modules: courseModules,
      lessons: rawLessons,
      completedLessonIds,
      policy: resolveCourseUnlockPolicy(course.metadata),
      hasCourseQuizzes: courseQuizzes.length > 0,
      bestQuizScore
    });
    for (const [modId, unlockState] of Object.entries(unlockMap)) {
      moduleUnlockById.set(modId, unlockState);
    }
  }

  const availableCourses = courses.filter((c) => c.status === 'published' && !enrolledMap.has(c.id));

  const lessons: StudentLessonSummary[] = rawLessons
    .filter((lesson) => {
      if (lesson.published === false) return false;
      const mod = moduleMap.get(lesson.module_id);
      if (!mod) return false;
      return enrolledMap.has(mod.course_id);
    })
    .map((lesson) => {
      const mod = moduleMap.get(lesson.module_id);
      const course = mod ? courseMap.get(mod.course_id) : undefined;
      const enrollment = mod ? enrolledMap.get(mod.course_id) : undefined;
      const progress = enrollment?.progress ?? 0;
      const isLessonCompleted = completedLessonIds.has(lesson.id) || progress >= 100;
      const status: StudentLessonSummary['status'] =
        isLessonCompleted ? 'completed' : progress > 0 ? 'in progress' : 'upcoming';
      const unlockState = mod ? moduleUnlockById.get(mod.id) : undefined;

      const contentObj =
        lesson.content && typeof lesson.content === 'object'
          ? (lesson.content as Record<string, unknown>)
          : null;
      const body =
        (typeof contentObj?.body === 'string' && contentObj.body) ||
        lesson.summary ||
        'Review this lesson module and complete the accompanying activities.';
      const sourceUrl =
        typeof contentObj?.source_url === 'string' && contentObj.source_url.trim()
          ? contentObj.source_url.trim()
          : null;

      return {
        id: lesson.id,
        courseId: mod?.course_id ?? '',
        moduleId: lesson.module_id,
        modulePosition: mod?.position ?? 0,
        title: lesson.title,
        summary: lesson.summary ?? '',
        body,
        sourceUrl,
        course: course?.title ?? 'STEAM Course',
        module: mod?.title ?? 'Module',
        duration: lesson.duration_minutes ? `${lesson.duration_minutes} min` : '15 min',
        status,
        completed: isLessonCompleted,
        unlocked: unlockState ? unlockState.unlocked : true,
        lockReason: unlockState ? unlockState.lockReason : null
      };
    });

  const attemptByAssessment = new Map<string, Attempt>();
  for (const att of attempts) {
    if (!attemptByAssessment.has(att.assessment_id)) {
      attemptByAssessment.set(att.assessment_id, att);
    }
  }

  const assessments: StudentAssessmentSummary[] = rawAssessments
    .filter(
      (a) =>
        attemptByAssessment.has(a.id) ||
        (enrolledMap.has(a.course_id) && (a.published || a.status === 'published'))
    )
    .map((a) => {
      const attempt = attemptByAssessment.get(a.id);
      const status: StudentAssessmentSummary['status'] =
        attempt?.status === 'graded' || attempt?.status === 'returned'
          ? 'graded'
          : attempt?.status === 'submitted'
            ? 'submitted'
            : 'pending';
      return {
        id: a.id,
        title: a.title,
        course: courseMap.get(a.course_id)?.title ?? 'STEAM Course',
        type: a.assessment_type.charAt(0).toUpperCase() + a.assessment_type.slice(1),
        dueDate: formatShortDate(a.due_date),
        status,
        score: attempt?.score ?? null
      };
    });

  const certificates: StudentCertificateSummary[] = enrollments
    .filter((e) => e.status === 'completed' || e.progress >= 100)
    .map((e) => ({
      id: `cert-${e.id}`,
      course: e.title,
      issuedAt: formatShortDate(e.completedAt ?? e.updatedAt ?? new Date().toISOString()),
      status: 'issued' as const,
      code: `SF-LMS-${(e.enrollmentId ?? e.id).slice(0, 8).toUpperCase()}`
    }));

  const baseHours = enrollments.reduce((sum, e) => sum + Math.round(e.progress / 10), 0);
  const quizHours = attempts.length * 2;
  const totalActivity = baseHours + quizHours;
  const history: LearningHistoryPoint[] =
    totalActivity === 0
      ? [
          { label: 'Week 1', value: 0 },
          { label: 'Week 2', value: 0 },
          { label: 'Week 3', value: 0 },
          { label: 'Current', value: 0 }
        ]
      : [
          { label: 'Week 1', value: Math.round(baseHours * 0.4) },
          { label: 'Week 2', value: Math.round(baseHours * 0.6) },
          { label: 'Week 3', value: Math.round(baseHours * 0.8 + quizHours) },
          { label: 'Current', value: totalActivity }
        ];

  return {
    enrollments,
    availableCourses,
    lessons,
    assessments,
    certificates,
    history
  };
}
