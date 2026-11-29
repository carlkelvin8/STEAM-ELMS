import type { Course, Enrollment, Lesson, Assessment, Certificate } from '@/database/schema';

export type StudentCourseSummary = {
  id: string;
  title: string;
  summary: string;
  level: string;
  progress: number;
  status: 'active' | 'completed' | 'pending';
};

export type StudentLessonSummary = {
  id: string;
  title: string;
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

export async function fetchStudentEnrollments(userId: string): Promise<StudentCourseSummary[]> {
  return [
    {
      id: 'course-1',
      title: 'Digital Learning Design',
      summary: 'Create engaging lessons and learning paths with instructional design best practices.',
      level: 'Intermediate',
      progress: 82,
      status: 'active'
    },
    {
      id: 'course-2',
      title: 'Foundations of Analytics',
      summary: 'Understand analytics workflows, performance indicators, and learner insights.',
      level: 'Beginner',
      progress: 42,
      status: 'active'
    }
  ];
}

export async function fetchStudentLessons(userId: string): Promise<StudentLessonSummary[]> {
  return [
    {
      id: 'lesson-1',
      title: 'Designing effective assessments',
      course: 'Digital Learning Design',
      module: 'Assessment Strategies',
      duration: '22 min',
      status: 'in progress'
    },
    {
      id: 'lesson-2',
      title: 'Interpreting learner progress',
      course: 'Foundations of Analytics',
      module: 'Data Insights',
      duration: '18 min',
      status: 'upcoming'
    }
  ];
}

export async function fetchStudentAssessments(userId: string): Promise<StudentAssessmentSummary[]> {
  return [
    {
      id: 'assessment-1',
      title: 'Learning path quiz',
      course: 'Digital Learning Design',
      type: 'Quiz',
      dueDate: 'June 5',
      status: 'pending'
    },
    {
      id: 'assessment-2',
      title: 'Reflection assignment',
      course: 'Foundations of Analytics',
      type: 'Assignment',
      dueDate: 'June 12',
      status: 'pending'
    }
  ];
}

export async function fetchStudentCertificates(userId: string): Promise<StudentCertificateSummary[]> {
  return [
    {
      id: 'certificate-1',
      course: 'Intro to Instructional Design',
      issuedAt: 'May 18, 2026',
      status: 'issued',
      code: 'SF-LMS-0821'
    }
  ];
}

export async function fetchLearningHistory(userId: string): Promise<LearningHistoryPoint[]> {
  return [
    { label: 'Week 1', value: 8 },
    { label: 'Week 2', value: 12 },
    { label: 'Week 3', value: 18 },
    { label: 'Week 4', value: 23 },
    { label: 'Week 5', value: 20 }
  ];
}
