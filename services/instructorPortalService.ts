import type { Assessment, Course } from '@/database/schema';

export type InstructorCourseSummary = {
  id: string;
  title: string;
  status: 'draft' | 'published' | 'archived';
  students: number;
  progress: number;
  publishedAt: string;
};

export type InstructorModuleSummary = {
  id: string;
  title: string;
  lessons: number;
  published: boolean;
  updatedAt: string;
};

export type InstructorStudentProgress = {
  id: string;
  student: string;
  course: string;
  completion: number;
  grade: string;
  active: boolean;
};

export type InstructorAssessmentSummary = {
  id: string;
  title: string;
  course: string;
  type: string;
  dueDate: string;
  submissions: number;
};

export type InstructorGradingTask = {
  id: string;
  title: string;
  course: string;
  pending: number;
  deadline: string;
};

export type EngagementHistoryPoint = {
  label: string;
  value: number;
};

export async function fetchInstructorCourses(userId: string): Promise<InstructorCourseSummary[]> {
  return [
    {
      id: 'course-1',
      title: 'Digital Learning Design',
      status: 'published',
      students: 148,
      progress: 82,
      publishedAt: 'Apr 12, 2026'
    },
    {
      id: 'course-2',
      title: 'Instructional Analytics',
      status: 'published',
      students: 93,
      progress: 68,
      publishedAt: 'May 5, 2026'
    },
    {
      id: 'course-3',
      title: 'Course Creation Lab',
      status: 'draft',
      students: 0,
      progress: 0,
      publishedAt: 'Draft'
    }
  ];
}

export async function fetchInstructorModules(courseId: string): Promise<InstructorModuleSummary[]> {
  return [
    {
      id: 'module-1',
      title: 'Course structure and outcomes',
      lessons: 4,
      published: true,
      updatedAt: 'May 18, 2026'
    },
    {
      id: 'module-2',
      title: 'Assessment design',
      lessons: 3,
      published: true,
      updatedAt: 'May 21, 2026'
    },
    {
      id: 'module-3',
      title: 'Engagement analytics',
      lessons: 2,
      published: false,
      updatedAt: 'May 26, 2026'
    }
  ];
}

export async function fetchStudentProgress(userId: string): Promise<InstructorStudentProgress[]> {
  return [
    {
      id: 'stud-1',
      student: 'Nina Torres',
      course: 'Digital Learning Design',
      completion: 82,
      grade: 'A-',
      active: true
    },
    {
      id: 'stud-2',
      student: 'Jeremy Park',
      course: 'Instructional Analytics',
      completion: 63,
      grade: 'B+',
      active: true
    },
    {
      id: 'stud-3',
      student: 'Amara Patel',
      course: 'Digital Learning Design',
      completion: 100,
      grade: 'A',
      active: false
    }
  ];
}

export async function fetchTeachingAssessments(userId: string): Promise<InstructorAssessmentSummary[]> {
  return [
    {
      id: 'assess-1',
      title: 'Learning design quiz',
      course: 'Digital Learning Design',
      type: 'Quiz',
      dueDate: 'Jun 9',
      submissions: 34
    },
    {
      id: 'assess-2',
      title: 'Reflection assignment',
      course: 'Instructional Analytics',
      type: 'Assignment',
      dueDate: 'Jun 15',
      submissions: 18
    }
  ];
}

export async function fetchGradingQueue(userId: string): Promise<InstructorGradingTask[]> {
  return [
    {
      id: 'grade-1',
      title: 'Digital Learning Design quiz',
      course: 'Digital Learning Design',
      pending: 8,
      deadline: 'Today'
    },
    {
      id: 'grade-2',
      title: 'Analytics assignment',
      course: 'Instructional Analytics',
      pending: 12,
      deadline: 'Jun 12'
    }
  ];
}

export async function fetchEngagementAnalytics(userId: string): Promise<EngagementHistoryPoint[]> {
  return [
    { label: 'Week 1', value: 42 },
    { label: 'Week 2', value: 51 },
    { label: 'Week 3', value: 66 },
    { label: 'Week 4', value: 72 },
    { label: 'Week 5', value: 80 }
  ];
}
