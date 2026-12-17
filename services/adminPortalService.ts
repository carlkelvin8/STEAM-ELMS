import { supabase } from '@/lib/supabaseClient';
import type { Assessment, Course } from '@/database/schema';

export type AdminUserSummary = {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  email: string;
  avatarUrl?: string | null;
  role: 'student' | 'instructor' | 'administrator';
  status: 'active' | 'pending' | 'suspended';
  lastLogin: string;
};

export type InstitutionSummary = {
  id: string;
  name: string;
  slug?: string;
  website?: string;
  region: string;
  courses: number;
  activeUsers: number;
  status: 'active' | 'offline';
};

export type ConfigurationMetric = {
  label: string;
  value: string;
  description: string;
};

export type ModerationTask = {
  id: string;
  kind: 'course' | 'assessment';
  contentTitle: string;
  course: string;
  submittedBy: string;
  status: 'draft' | 'published' | 'archived';
  assigned: string;
};

export type PlatformAnalytics = {
  activeUsers: number;
  coursesPublished: number;
  totalCourses: number;
  totalAssessments: number;
  totalEnrollments: number;
  retentionRate: number;
};

export type ReportSummary = {
  id: string;
  title: string;
  category: string;
  updatedAt: string;
  status: 'ready' | 'scheduled' | 'failed';
  summary: string;
};

function formatDate(value: string | null | undefined): string {
  if (!value) return 'Recently';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export async function fetchAdminUsers(): Promise<AdminUserSummary[]> {
  const response = await fetch('/api/admin/users');
  if (!response.ok) {
    throw new Error('Unable to load users.');
  }
  const rows = (await response.json()) as AdminUserSummary[];
  return rows.map((row) => ({
    ...row,
    lastLogin: formatDate(row.lastLogin)
  }));
}

export async function createAdminUser(payload: {
  email: string;
  firstName: string;
  lastName: string;
  role: 'student' | 'instructor' | 'administrator';
  password?: string;
}): Promise<AdminUserSummary> {
  const response = await fetch('/api/admin/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to create user.');
  }
  return response.json();
}

export async function updateAdminUser(payload: {
  id: string;
  firstName?: string;
  lastName?: string;
  role?: 'student' | 'instructor' | 'administrator';
}): Promise<void> {
  const response = await fetch('/api/admin/users', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update user.');
  }
}

export async function deleteAdminUser(id: string): Promise<void> {
  const response = await fetch(`/api/admin/users?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete user.');
  }
}

export async function bulkImportAdminUsers(
  users: Array<{
    firstName: string;
    lastName: string;
    email: string;
    role: 'student' | 'instructor' | 'administrator';
  }>,
  defaultPassword?: string
): Promise<{
  createdCount: number;
  skippedCount: number;
  skippedEmails: string[];
  createdUsers: AdminUserSummary[];
}> {
  const response = await fetch('/api/admin/users/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ users, defaultPassword })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to import users.');
  }
  return response.json();
}

export async function fetchInstitutions(): Promise<InstitutionSummary[]> {
  const [instRes, coursesRes, users] = await Promise.all([
    supabase.from('institutions').select('*'),
    fetch('/api/lms/courses'),
    fetchAdminUsers().catch(() => [])
  ]);

  const institutions = (instRes.data ?? []) as Array<{
    id: string;
    name: string;
    slug: string;
    website?: string | null;
  }>;
  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];

  return institutions.map((inst, index) => {
    const matchedCourses = courses.filter(
      (c) => c.institution_id === inst.id || (!c.institution_id && index === 0)
    ).length;
    return {
      id: inst.id,
      name: inst.name,
      slug: inst.slug,
      website: inst.website ?? '',
      region: inst.website || 'Local Campus',
      courses: matchedCourses,
      activeUsers: index === 0 ? users.length : 0,
      status: 'active' as const
    };
  });
}

export async function createInstitution(payload: {
  name: string;
  website?: string;
}): Promise<void> {
  const slug =
    payload.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || `inst-${Date.now()}`;
  const { error } = await supabase.from('institutions').insert({
    name: payload.name.trim(),
    slug: `${slug}-${Date.now().toString(36)}`,
    website: payload.website?.trim() || null
  });
  if (error) {
    throw new Error(error.message || 'Unable to create institution.');
  }
}

export async function deleteInstitution(id: string): Promise<void> {
  const { error } = await supabase.from('institutions').delete().eq('id', id);
  if (error) {
    throw new Error(error.message || 'Unable to delete institution.');
  }
}

export async function fetchConfigurationMetrics(): Promise<ConfigurationMetric[]> {
  const [users, coursesRes, assessmentsRes] = await Promise.all([
    fetchAdminUsers().catch(() => []),
    fetch('/api/lms/courses'),
    fetch('/api/lms/assessments')
  ]);
  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const assessments: Assessment[] = assessmentsRes.ok ? await assessmentsRes.json() : [];

  return [
    {
      label: 'Auth mode',
      value: 'Local SQLite Session + RBAC',
      description: 'Role-based access control active across Student, Instructor, and Admin.'
    },
    {
      label: 'Registered accounts',
      value: `${users.length} active`,
      description: 'Total user accounts stored in local SQLite.'
    },
    {
      label: 'Content catalog',
      value: `${courses.length} courses · ${assessments.length} assessments`,
      description: 'Live courses and assessments persisted in the database.'
    }
  ];
}

export async function fetchModerationTasks(): Promise<ModerationTask[]> {
  const [coursesRes, assessmentsRes, users] = await Promise.all([
    fetch('/api/lms/courses'),
    fetch('/api/lms/assessments'),
    fetchAdminUsers().catch(() => [])
  ]);

  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const assessments: Assessment[] = assessmentsRes.ok ? await assessmentsRes.json() : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));
  const courseMap = new Map(courses.map((c) => [c.id, c.title]));

  const courseTasks: ModerationTask[] = courses.map((course) => ({
    id: course.id,
    kind: 'course',
    contentTitle: course.title,
    course: course.level,
    submittedBy: userMap.get(course.created_by) ?? 'Instructor',
    status: course.status,
    assigned: 'Admin Review'
  }));

  const assessmentTasks: ModerationTask[] = assessments.map((a) => ({
    id: a.id,
    kind: 'assessment',
    contentTitle: a.title,
    course: courseMap.get(a.course_id) ?? 'Course',
    submittedBy: (a.created_by && userMap.get(a.created_by)) || 'Instructor',
    status:
      a.status === 'archived'
        ? 'archived'
        : a.published || a.status === 'published'
          ? 'published'
          : 'draft',
    assigned: 'Admin Review'
  }));

  return [...courseTasks, ...assessmentTasks];
}

export async function moderateContentItem(
  kind: 'course' | 'assessment',
  id: string,
  status: 'published' | 'draft' | 'archived'
): Promise<void> {
  const endpoint = kind === 'course' ? '/api/lms/courses' : '/api/lms/assessments';
  const response = await fetch(endpoint, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id,
      status,
      ...(kind === 'assessment' ? { published: status === 'published' } : {})
    })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update content status.');
  }
}

export async function fetchPlatformAnalytics(): Promise<PlatformAnalytics> {
  const [users, coursesRes, assessmentsRes, enrollmentsRes] = await Promise.all([
    fetchAdminUsers().catch(() => []),
    fetch('/api/lms/courses'),
    fetch('/api/lms/assessments'),
    supabase.from('enrollments').select('id,status,progress')
  ]);

  const courses: Course[] = coursesRes.ok ? await coursesRes.json() : [];
  const assessments: Assessment[] = assessmentsRes.ok ? await assessmentsRes.json() : [];
  const enrollments = (enrollmentsRes.data ?? []) as Array<{ id: string; status: string; progress: number }>;

  const publishedCourses = courses.filter((c) => c.status === 'published').length;
  const activeEnrollments = enrollments.filter((e) => e.status === 'active' || e.status === 'completed').length;
  const retentionRate =
    enrollments.length > 0
      ? Math.round((activeEnrollments / enrollments.length) * 100)
      : 100;

  return {
    activeUsers: users.length,
    coursesPublished: publishedCourses,
    totalCourses: courses.length,
    totalAssessments: assessments.length,
    totalEnrollments: enrollments.length,
    retentionRate
  };
}

export async function fetchReportSummaries(): Promise<ReportSummary[]> {
  const analytics = await fetchPlatformAnalytics();
  const today = formatDate(new Date().toISOString());

  return [
    {
      id: 'report-platform-health',
      title: 'Platform engagement & catalog overview',
      category: 'Analytics',
      updatedAt: today,
      status: 'ready',
      summary: `${analytics.activeUsers} active users, ${analytics.coursesPublished} published courses (${analytics.totalCourses} total), and ${analytics.totalAssessments} assessments across ${analytics.totalEnrollments} enrollments.`
    },
    {
      id: 'report-retention',
      title: 'Learner retention & completion summary',
      category: 'Retention',
      updatedAt: today,
      status: 'ready',
      summary: `Current enrollment retention rate is ${analytics.retentionRate}% across active learners in STEAM-CCW Academy.`
    }
  ];
}
