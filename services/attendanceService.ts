import type { AttendanceStatus } from '@/lib/attendance';

export type AttendanceRecordItem = {
  id: string;
  session_id: string;
  user_id: string;
  student_name: string;
  student_email: string;
  status: AttendanceStatus;
  notes: string | null;
  checked_in_at: string;
};

export type EnrolledStudentOption = {
  user_id: string;
  name: string;
  email: string;
};

export type AttendanceSessionItem = {
  id: string;
  course_id: string;
  course_title: string;
  created_by: string;
  title: string;
  session_date: string;
  join_code: string;
  status: 'open' | 'closed';
  created_at: string;
  records: AttendanceRecordItem[];
  enrolled_students: EnrolledStudentOption[];
  my_record?: AttendanceRecordItem | null;
};

export async function fetchAttendanceData(courseId?: string): Promise<AttendanceSessionItem[]> {
  const query = courseId ? `?course_id=${encodeURIComponent(courseId)}` : '';
  const response = await fetch(`/api/lms/attendance${query}`);
  if (!response.ok) {
    throw new Error('Unable to load attendance sessions');
  }
  return response.json();
}

export async function createAttendanceSession(payload: {
  course_id: string;
  title: string;
  session_date: string;
}): Promise<AttendanceSessionItem> {
  const response = await fetch('/api/lms/attendance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to create attendance session');
  }
  return response.json();
}

export async function toggleAttendanceSession(
  id: string,
  status: 'open' | 'closed'
): Promise<void> {
  const response = await fetch('/api/lms/attendance', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, status })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update session');
  }
}

export async function markStudentAttendance(payload: {
  session_id: string;
  user_id: string;
  status: AttendanceStatus;
  notes?: string;
}): Promise<void> {
  const response = await fetch('/api/lms/attendance', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to mark attendance');
  }
}

export async function deleteAttendanceSession(id: string): Promise<void> {
  const response = await fetch(`/api/lms/attendance?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete session');
  }
}

export async function checkInWithCode(joinCode: string): Promise<{
  session_title: string;
  status: AttendanceStatus;
}> {
  const response = await fetch('/api/lms/attendance/checkin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ join_code: joinCode })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to check in');
  }
  return response.json();
}
