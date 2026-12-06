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
