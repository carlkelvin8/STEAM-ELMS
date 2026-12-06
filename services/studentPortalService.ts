import { supabase } from '@/lib/supabaseClient';
import type { Assessment, Attempt, Course, Lesson, Module } from '@/database/schema';

export type StudentCourseSummary = {
  id: string;
  enrollmentId?: string;
  title: string;
  summary: string;
  level: string;
  progress: number;
  status: 'active' | 'completed' | 'pending';
};

export type StudentLessonSummary = {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  summary: string;
  body: string;
  course: string;
  module: string;
  duration: string;
  status: 'upcoming' | 'in progress' | 'completed';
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
  }>;
  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  return enrollments
    .filter((e) => e.status !== 'dropped')
    .map((e) => {
      const course = courseMap.get(e.course_id);
      return {
        id: e.course_id,
        enrollmentId: e.id,
        title: course?.title ?? 'Untitled Course',
        summary: course?.summary || course?.description || 'Enrolled course',
        level: course?.level ?? 'beginner',
        progress: Number(e.progress ?? 0),
        status: e.status === 'completed' ? 'completed' : e.status === 'pending' ? 'pending' : 'active'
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
  progress: number
): Promise<void> {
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
      const mod = moduleMap.get(lesson.module_id);
      if (!mod) return false;
      return enrolledMap.size === 0 || enrolledMap.has(mod.course_id);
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

      return {
        id: lesson.id,
        courseId: mod?.course_id ?? '',
        moduleId: lesson.module_id,
        title: lesson.title,
        summary: lesson.summary ?? '',
        body,
        course: course?.title ?? 'STEAM Course',
        module: mod?.title ?? 'Module',
        duration: lesson.duration_minutes ? `${lesson.duration_minutes} min` : '15 min',
        status
      };
    });
}

export async function fetchStudentAssessments(userId: string): Promise<StudentAssessmentSummary[]> {
  if (!userId || userId === 'current-user') return [];

  const [assessmentsRes, coursesRes, attemptsRes] = await Promise.all([
    fetch('/api/lms/assessments'),
    fetch('/api/lms/courses'),
    fetch(`/api/lms/attempts?user_id=${encodeURIComponent(userId)}`)
  ]);

  const assessments: Assessment[] = assessmentsRes.ok ? await assessmentsRes.json() : [];
  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const attempts: Attempt[] = attemptsRes.ok ? await attemptsRes.json() : [];

  const courseMap = new Map(courses.map((c) => [c.id, c]));
  const attemptByAssessment = new Map<string, Attempt>();
  for (const att of attempts) {
    if (!attemptByAssessment.has(att.assessment_id)) {
      attemptByAssessment.set(att.assessment_id, att);
    }
  }

  return assessments
    .filter((a) => a.published || a.status === 'published' || attemptByAssessment.has(a.id))
    .map((a) => {
      const attempt = attemptByAssessment.get(a.id);
      const status: StudentAssessmentSummary['status'] =
        attempt?.status === 'graded'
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
      issuedAt: formatShortDate(new Date().toISOString()),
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
  return [
    { label: 'Week 1', value: Math.max(2, Math.round(baseHours * 0.4)) },
    { label: 'Week 2', value: Math.max(3, Math.round(baseHours * 0.6)) },
    { label: 'Week 3', value: Math.max(4, Math.round(baseHours * 0.8 + quizHours)) },
    { label: 'Current', value: Math.max(1, baseHours + quizHours) }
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

  const [enrollmentsRes, coursesRes, modulesRes, lessonsRes, assessmentsRes, attemptsRes] =
    await Promise.all([
      supabase.from('enrollments').select('*').eq('user_id', userId),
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
      return {
        id: e.course_id,
        enrollmentId: e.id,
        title: course?.title ?? 'Untitled Course',
        summary: course?.summary || course?.description || 'Enrolled course',
        level: course?.level ?? 'beginner',
        progress: Number(e.progress ?? 0),
        status: e.status === 'completed' ? 'completed' : e.status === 'pending' ? 'pending' : 'active'
      };
    });

  const enrolledMap = new Map(enrollments.map((e) => [e.id, e]));
  const availableCourses = courses.filter((c) => c.status === 'published' && !enrolledMap.has(c.id));

  const lessons: StudentLessonSummary[] = rawLessons
    .filter((lesson) => {
      const mod = moduleMap.get(lesson.module_id);
      if (!mod) return false;
      return enrolledMap.size === 0 || enrolledMap.has(mod.course_id);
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

      return {
        id: lesson.id,
        courseId: mod?.course_id ?? '',
        moduleId: lesson.module_id,
        title: lesson.title,
        summary: lesson.summary ?? '',
        body,
        course: course?.title ?? 'STEAM Course',
        module: mod?.title ?? 'Module',
        duration: lesson.duration_minutes ? `${lesson.duration_minutes} min` : '15 min',
        status
      };
    });

  const attemptByAssessment = new Map<string, Attempt>();
  for (const att of attempts) {
    if (!attemptByAssessment.has(att.assessment_id)) {
      attemptByAssessment.set(att.assessment_id, att);
    }
  }

  const assessments: StudentAssessmentSummary[] = rawAssessments
    .filter((a) => a.published || a.status === 'published' || attemptByAssessment.has(a.id))
    .map((a) => {
      const attempt = attemptByAssessment.get(a.id);
      const status: StudentAssessmentSummary['status'] =
        attempt?.status === 'graded'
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
      issuedAt: formatShortDate(new Date().toISOString()),
      status: 'issued' as const,
      code: `SF-LMS-${(e.enrollmentId ?? e.id).slice(0, 8).toUpperCase()}`
    }));

  const baseHours = enrollments.reduce((sum, e) => sum + Math.round(e.progress / 10), 0);
  const quizHours = attempts.length * 2;
  const history: LearningHistoryPoint[] = [
    { label: 'Week 1', value: Math.max(2, Math.round(baseHours * 0.4)) },
    { label: 'Week 2', value: Math.max(3, Math.round(baseHours * 0.6)) },
    { label: 'Week 3', value: Math.max(4, Math.round(baseHours * 0.8 + quizHours)) },
    { label: 'Current', value: Math.max(1, baseHours + quizHours) }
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
