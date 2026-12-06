export type CourseReportStat = {
  id: string;
  title: string;
  status: string;
  level: string;
  enrollments: number;
  avgProgress: number;
  avgScore: number | null;
};

export type StudentRosterRow = {
  id: string;
  studentName: string;
  email: string;
  avatarUrl?: string | null;
  courseTitle: string;
  progress: number;
  status: string;
  finalGrade?: number | null;
  letterGrade?: string | null;
  gradeRemarks?: string | null;
  gradedAt?: string | null;
};

import type { AtRiskLearnerAlert } from '@/lib/atRiskAlerts';

export type { AtRiskLearnerAlert };

export type InstructorReportData = {
  courseStats: CourseReportStat[];
  studentRoster: StudentRosterRow[];
  atRiskLearners?: AtRiskLearnerAlert[];
};

export async function fetchInstructorReport(): Promise<InstructorReportData> {
  const response = await fetch('/api/instructor/reports');
  if (!response.ok) {
    throw new Error('Unable to load instructor report');
  }
  return response.json();
}

export async function saveStudentFinalGrade(payload: {
  enrollment_id: string;
  final_grade: number | null;
  remarks?: string | null;
}): Promise<{
  enrollment_id: string;
  finalGrade: number | null;
  letterGrade: string | null;
  gradeRemarks: string | null;
  gradedAt: string | null;
}> {
  const response = await fetch('/api/instructor/grades', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to save final grade');
  }
  return response.json();
}
