export type RoleName = 'student' | 'instructor' | 'administrator';

export interface Role {
  id: string;
  name: string;
  description?: string;
  created_at: string;
}

export interface Institution {
  id: string;
  name: string;
  slug: string;
  website?: string;
  logo_url?: string;
  created_at: string;
  updated_at: string;
}

export interface AppUser {
  id: string;
  email: string;
  phone?: string;
  created_at: string;
  last_seen_at?: string;
}

export interface Profile {
  id: string;
  user_id: string;
  institution_id?: string;
  first_name: string;
  last_name: string;
  display_name?: string;
  role: RoleName;
  timezone: string;
  locale: string;
  biography?: string;
  avatar_url?: string;
  skills?: string[];
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role_id: string;
  assigned_by?: string;
  assigned_at: string;
}

export type CourseStatus = 'draft' | 'published' | 'archived';
export type EnrollmentStatus = 'active' | 'completed' | 'dropped' | 'pending';
export type AssessmentType = 'quiz' | 'assignment' | 'survey';
export type QuestionType = 'multiple_choice' | 'multiple_select' | 'short_answer' | 'boolean' | 'essay';
export type AttemptStatus = 'in_progress' | 'submitted' | 'graded' | 'returned';
export type AnnouncementTarget = 'all' | 'students' | 'instructors';
export type CertificateStatus = 'issued' | 'revoked';
export type AnalyticsEventType =
  | 'page_view'
  | 'lesson_complete'
  | 'quiz_submitted'
  | 'login'
  | 'certificate_issued'
  | 'content_downloaded';
export type ActivityAction =
  | 'signin'
  | 'signout'
  | 'course_created'
  | 'course_updated'
  | 'lesson_completed'
  | 'assessment_submitted'
  | 'certificate_issued'
  | 'profile_updated';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  institution_id?: string;
  created_by: string;
  title: string;
  slug: string;
  summary?: string;
  description?: string;
  status: CourseStatus;
  level: 'beginner' | 'intermediate' | 'advanced';
  cover_image_url?: string;
  published_at?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface CourseCategory {
  id: string;
  course_id: string;
  category_id: string;
  created_at: string;
}

export interface Module {
  id: string;
  course_id: string;
  title: string;
  summary?: string;
  position: number;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Lesson {
  id: string;
  module_id: string;
  title: string;
  summary?: string;
  content?: Record<string, unknown>;
  position: number;
  duration_minutes?: number;
  published: boolean;
  created_at: string;
  updated_at: string;
}

export interface LearningMaterial {
  id: string;
  lesson_id: string;
  title: string;
  material_type: 'video' | 'document' | 'presentation' | 'link' | 'resource';
  source_url?: string;
  content?: Record<string, unknown>;
  position: number;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Enrollment {
  id: string;
  user_id: string;
  course_id: string;
  enrolled_at: string;
  status: EnrollmentStatus;
  progress: number;
  grade?: number;
  metadata?: Record<string, unknown>;
  updated_at: string;
}

export interface ProgressTracking {
  id: string;
  enrollment_id: string;
  lesson_id: string;
  completed: boolean;
  completed_at?: string;
  score?: number;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Assessment {
  id: string;
  course_id: string;
  lesson_id?: string;
  title: string;
  description?: string;
  assessment_type: AssessmentType;
  status?: 'draft' | 'published' | 'archived' | string;
  due_date?: string;
  passing_score?: number;
  max_attempts: number;
  duration_minutes?: number;
  published: boolean;
  created_by?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  assessment_id: string;
  question_type: QuestionType;
  prompt: string;
  choices?: Record<string, unknown>;
  correct_answer?: Record<string, unknown>;
  points: number;
  metadata?: Record<string, unknown>;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Attempt {
  id: string;
  assessment_id: string;
  user_id?: string;
  enrollment_id: string;
  started_at: string;
  submitted_at?: string;
  status: AttemptStatus;
  score?: number;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Answer {
  id: string;
  attempt_id: string;
  question_id: string;
  response?: Record<string, unknown>;
  score?: number;
  feedback?: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  course_id?: string;
  institution_id?: string;
  title: string;
  body: string;
  target: AnnouncementTarget;
  visible: boolean;
  starts_at: string;
  ends_at?: string;
  created_by: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Certificate {
  id: string;
  enrollment_id: string;
  code: string;
  issued_at: string;
  expires_at?: string;
  status: CertificateStatus;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsEvent {
  id?: string;
  user_id: string;
  course_id?: string;
  module_id?: string;
  lesson_id?: string;
  event_type: AnalyticsEventType;
  metadata?: Record<string, unknown>;
  created_at?: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  action: ActivityAction;
  subject_type?: string;
  subject_id?: string;
  details?: Record<string, unknown>;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface SystemSetting {
  id: string;
  key: string;
  value: Record<string, unknown>;
  description?: string;
  updated_by?: string;
  updated_at: string;
}
