-- PostgreSQL schema for Saint Francis Dofredo LMS

-- Required extension for UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Roles and access controls
CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  website text,
  logo_url text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS app_users (
  id uuid PRIMARY KEY,
  email text NOT NULL UNIQUE,
  phone text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  last_seen_at timestamp with time zone,
  FOREIGN KEY (id) REFERENCES auth.users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  institution_id uuid,
  first_name text NOT NULL,
  last_name text NOT NULL,
  display_name text,
  role text NOT NULL DEFAULT 'student',
  timezone text DEFAULT 'UTC',
  locale text DEFAULT 'en',
  biography text,
  avatar_url text,
  skills text[],
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  FOREIGN KEY (institution_id) REFERENCES institutions (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role_id uuid NOT NULL,
  assigned_by uuid,
  assigned_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
  FOREIGN KEY (assigned_by) REFERENCES app_users (id) ON DELETE SET NULL,
  UNIQUE (user_id, role_id)
);

CREATE TYPE course_status AS ENUM ('draft', 'published', 'archived');
CREATE TYPE enrollment_status AS ENUM ('active', 'completed', 'dropped', 'pending');
CREATE TYPE assessment_type AS ENUM ('quiz', 'assignment', 'survey');
CREATE TYPE question_type AS ENUM ('multiple_choice', 'multiple_select', 'short_answer', 'boolean', 'essay');
CREATE TYPE attempt_status AS ENUM ('in_progress', 'submitted', 'graded', 'returned');
CREATE TYPE announcement_target AS ENUM ('all', 'students', 'instructors');
CREATE TYPE certificate_status AS ENUM ('issued', 'revoked');
CREATE TYPE analytics_event_type AS ENUM ('page_view', 'lesson_complete', 'quiz_submitted', 'login', 'certificate_issued', 'content_downloaded');
CREATE TYPE activity_action AS ENUM ('signin', 'signout', 'course_created', 'course_updated', 'lesson_completed', 'assessment_submitted', 'certificate_issued', 'profile_updated');

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text,
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid,
  created_by uuid NOT NULL,
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  summary text,
  description text,
  status course_status NOT NULL DEFAULT 'draft',
  level text CHECK (level IN ('beginner', 'intermediate', 'advanced')) NOT NULL DEFAULT 'beginner',
  cover_image_url text,
  published_at timestamp with time zone,
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (institution_id) REFERENCES institutions (id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES app_users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS course_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL,
  category_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE,
  UNIQUE (course_id, category_id)
);

CREATE TABLE IF NOT EXISTS modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL,
  title text NOT NULL,
  summary text,
  position int NOT NULL DEFAULT 0,
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL,
  title text NOT NULL,
  summary text,
  content jsonb,
  position int NOT NULL DEFAULT 0,
  duration_minutes int,
  published boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (module_id) REFERENCES modules (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS learning_materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL,
  title text NOT NULL,
  material_type text CHECK (material_type IN ('video', 'document', 'presentation', 'link', 'resource')) NOT NULL DEFAULT 'document',
  source_url text,
  content jsonb,
  position int NOT NULL DEFAULT 0,
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS enrollments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  course_id uuid NOT NULL,
  enrolled_at timestamp with time zone NOT NULL DEFAULT now(),
  status enrollment_status NOT NULL DEFAULT 'active',
  progress numeric(5,2) NOT NULL DEFAULT 0,
  grade numeric(5,2),
  metadata jsonb,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  UNIQUE (user_id, course_id)
);

CREATE TABLE IF NOT EXISTS progress_tracking (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  lesson_id uuid NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  completed_at timestamp with time zone,
  score numeric(5,2),
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (enrollment_id) REFERENCES enrollments (id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE CASCADE,
  UNIQUE (enrollment_id, lesson_id)
);

CREATE TABLE IF NOT EXISTS assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL,
  lesson_id uuid,
  created_by uuid,
  title text NOT NULL,
  description text,
  assessment_type assessment_type NOT NULL DEFAULT 'quiz',
  due_date timestamp with time zone,
  status course_status NOT NULL DEFAULT 'draft',
  passing_score numeric(5,2) DEFAULT 0,
  max_attempts int DEFAULT 1,
  duration_minutes int,
  published boolean NOT NULL DEFAULT false,
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES app_users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid,
  question_type question_type NOT NULL,
  prompt text NOT NULL,
  choices jsonb,
  correct_answer jsonb,
  points numeric(5,2) NOT NULL DEFAULT 1,
  metadata jsonb,
  position int NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (assessment_id) REFERENCES assessments (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL,
  user_id uuid NOT NULL,
  enrollment_id uuid,
  started_at timestamp with time zone NOT NULL DEFAULT now(),
  submitted_at timestamp with time zone,
  status attempt_status NOT NULL DEFAULT 'in_progress',
  score numeric(5,2),
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (assessment_id) REFERENCES assessments (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  FOREIGN KEY (enrollment_id) REFERENCES enrollments (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL,
  question_id uuid NOT NULL,
  response jsonb,
  score numeric(5,2),
  feedback text,
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (attempt_id) REFERENCES attempts (id) ON DELETE CASCADE,
  FOREIGN KEY (question_id) REFERENCES questions (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid,
  institution_id uuid,
  title text NOT NULL,
  body text NOT NULL,
  target announcement_target NOT NULL DEFAULT 'all',
  visible boolean NOT NULL DEFAULT true,
  starts_at timestamp with time zone NOT NULL DEFAULT now(),
  ends_at timestamp with time zone,
  created_by uuid NOT NULL,
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE CASCADE,
  FOREIGN KEY (institution_id) REFERENCES institutions (id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES app_users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  enrollment_id uuid NOT NULL,
  code text NOT NULL UNIQUE,
  issued_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone,
  status certificate_status NOT NULL DEFAULT 'issued',
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (enrollment_id) REFERENCES enrollments (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  course_id uuid,
  module_id uuid,
  lesson_id uuid,
  event_type analytics_event_type NOT NULL,
  metadata jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses (id) ON DELETE SET NULL,
  FOREIGN KEY (module_id) REFERENCES modules (id) ON DELETE SET NULL,
  FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  action activity_action NOT NULL,
  subject_type text,
  subject_id uuid,
  details jsonb,
  ip_address text,
  user_agent text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id) REFERENCES app_users (id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL,
  description text,
  updated_by uuid,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  FOREIGN KEY (updated_by) REFERENCES app_users (id) ON DELETE SET NULL
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_courses_institution_id ON courses (institution_id);
CREATE INDEX IF NOT EXISTS idx_courses_created_by ON courses (created_by);
CREATE INDEX IF NOT EXISTS idx_enrollments_user_id ON enrollments (user_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_course_id ON enrollments (course_id);
CREATE INDEX IF NOT EXISTS idx_progress_tracking_enrollment_id ON progress_tracking (enrollment_id);
CREATE INDEX IF NOT EXISTS idx_assessments_course_id ON assessments (course_id);
CREATE INDEX IF NOT EXISTS idx_questions_assessment_id ON questions (assessment_id);
CREATE INDEX IF NOT EXISTS idx_attempts_enrollment_id ON attempts (enrollment_id);
CREATE INDEX IF NOT EXISTS idx_attempts_assessment_id ON attempts (assessment_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user_id ON analytics_events (user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_announcements_course_id ON announcements (course_id);
CREATE INDEX IF NOT EXISTS idx_announcements_institution_id ON announcements (institution_id);

-- Helper functions for policy evaluation
CREATE OR REPLACE FUNCTION public.is_admin() RETURNS boolean AS $$
  SELECT EXISTS(
    SELECT 1 FROM profiles p
    WHERE p.user_id = auth.uid() AND p.role = 'administrator'
  ) OR EXISTS(
    SELECT 1 FROM user_roles ur
    JOIN roles r ON ur.role_id = r.id
    WHERE ur.user_id = auth.uid() AND r.name = 'administrator'
  );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.is_instructor() RETURNS boolean AS $$
  SELECT EXISTS(
    SELECT 1 FROM profiles p
    WHERE p.user_id = auth.uid() AND p.role = 'instructor'
  ) OR EXISTS(
    SELECT 1 FROM user_roles ur
    JOIN roles r ON ur.role_id = r.id
    WHERE ur.user_id = auth.uid() AND r.name = 'instructor'
  ) OR public.is_admin();
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.can_manage_course(course_uuid uuid) RETURNS boolean AS $$
  SELECT EXISTS(
    SELECT 1 FROM courses c
    WHERE c.id = course_uuid AND (c.created_by = auth.uid() OR public.is_admin())
  );
$$ LANGUAGE sql STABLE;

CREATE OR REPLACE FUNCTION public.can_manage_lesson(lesson_uuid uuid) RETURNS boolean AS $$
  SELECT COALESCE(
    (
      SELECT public.can_manage_course(m.course_id)
      FROM lessons l
      JOIN modules m ON l.module_id = m.id
      WHERE l.id = lesson_uuid
      LIMIT 1
    ),
    false
  );
$$ LANGUAGE sql STABLE;

-- Row-level security policies
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY app_users_self_select ON app_users FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY app_users_self_update ON app_users FOR UPDATE USING (id = auth.uid() OR public.is_admin());
CREATE POLICY app_users_insert ON app_users FOR INSERT WITH CHECK (id = auth.uid() OR public.is_admin());

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profiles_self_select ON profiles FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY profiles_self_update ON profiles FOR UPDATE USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY profiles_insert ON profiles FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_admin());

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY user_roles_admin_select ON user_roles FOR SELECT USING (public.is_admin());
CREATE POLICY user_roles_admin_insert ON user_roles FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY user_roles_admin_update ON user_roles FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY user_roles_admin_delete ON user_roles FOR DELETE USING (public.is_admin());

ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_select ON roles FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY roles_admin_insert ON roles FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY roles_admin_update ON roles FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY roles_admin_delete ON roles FOR DELETE USING (public.is_admin());

ALTER TABLE institutions ENABLE ROW LEVEL SECURITY;
CREATE POLICY institutions_select ON institutions FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY institutions_admin_insert ON institutions FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY institutions_admin_update ON institutions FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY institutions_admin_delete ON institutions FOR DELETE USING (public.is_admin());

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY courses_select ON courses FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY courses_insert ON courses FOR INSERT WITH CHECK (created_by = auth.uid() OR public.is_admin());
CREATE POLICY courses_update ON courses FOR UPDATE USING (public.can_manage_course(id)) WITH CHECK (public.can_manage_course(id));
CREATE POLICY courses_delete ON courses FOR DELETE USING (public.can_manage_course(id));

ALTER TABLE course_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY course_categories_select ON course_categories FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY course_categories_admin_insert ON course_categories FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY course_categories_admin_update ON course_categories FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY course_categories_admin_delete ON course_categories FOR DELETE USING (public.is_admin());

ALTER TABLE modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY modules_select ON modules FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY modules_insert ON modules FOR INSERT WITH CHECK (public.can_manage_course(course_id));
CREATE POLICY modules_update ON modules FOR UPDATE USING (public.can_manage_course(course_id)) WITH CHECK (public.can_manage_course(course_id));
CREATE POLICY modules_delete ON modules FOR DELETE USING (public.can_manage_course(course_id));

ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY lessons_select ON lessons FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY lessons_insert ON lessons FOR INSERT WITH CHECK (public.can_manage_course((SELECT course_id FROM modules WHERE modules.id = module_id)));
CREATE POLICY lessons_update ON lessons FOR UPDATE USING (public.can_manage_course((SELECT course_id FROM modules WHERE modules.id = module_id))) WITH CHECK (public.can_manage_course((SELECT course_id FROM modules WHERE modules.id = module_id)));
CREATE POLICY lessons_delete ON lessons FOR DELETE USING (public.can_manage_course((SELECT course_id FROM modules WHERE modules.id = module_id)));

ALTER TABLE learning_materials ENABLE ROW LEVEL SECURITY;
CREATE POLICY materials_select ON learning_materials FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY materials_insert ON learning_materials FOR INSERT WITH CHECK (public.can_manage_lesson(lesson_id));
CREATE POLICY materials_update ON learning_materials FOR UPDATE USING (public.can_manage_lesson(lesson_id)) WITH CHECK (public.can_manage_lesson(lesson_id));
CREATE POLICY materials_delete ON learning_materials FOR DELETE USING (public.can_manage_lesson(lesson_id));

ALTER TABLE enrollments ENABLE ROW LEVEL SECURITY;
CREATE POLICY enrollments_self_select ON enrollments FOR SELECT USING (user_id = auth.uid() OR public.is_admin());
CREATE POLICY enrollments_self_modify ON enrollments FOR UPDATE USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid() OR public.is_admin());
CREATE POLICY enrollments_insert ON enrollments FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_admin());
CREATE POLICY enrollments_delete ON enrollments FOR DELETE USING (public.is_admin());

ALTER TABLE progress_tracking ENABLE ROW LEVEL SECURITY;
CREATE POLICY progress_self_select ON progress_tracking FOR SELECT USING (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY progress_self_insert ON progress_tracking FOR INSERT WITH CHECK (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY progress_self_update ON progress_tracking FOR UPDATE USING (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
) WITH CHECK (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
);

ALTER TABLE assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY assessments_select ON assessments FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY assessments_insert ON assessments FOR INSERT WITH CHECK (public.can_manage_course(course_id));
CREATE POLICY assessments_update ON assessments FOR UPDATE USING (public.can_manage_course(course_id)) WITH CHECK (public.can_manage_course(course_id));
CREATE POLICY assessments_delete ON assessments FOR DELETE USING (public.can_manage_course(course_id));

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY questions_select ON questions FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY questions_insert ON questions FOR INSERT WITH CHECK (public.can_manage_course((SELECT course_id FROM assessments WHERE assessments.id = assessment_id)));
CREATE POLICY questions_update ON questions FOR UPDATE USING (public.can_manage_course((SELECT course_id FROM assessments WHERE assessments.id = assessment_id))) WITH CHECK (public.can_manage_course((SELECT course_id FROM assessments WHERE assessments.id = assessment_id)));
CREATE POLICY questions_delete ON questions FOR DELETE USING (public.can_manage_course((SELECT course_id FROM assessments WHERE assessments.id = assessment_id)));

ALTER TABLE attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY attempts_self_select ON attempts FOR SELECT USING (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY attempts_self_insert ON attempts FOR INSERT WITH CHECK (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY attempts_self_update ON attempts FOR UPDATE USING (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
) WITH CHECK (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
);

ALTER TABLE answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY answers_self_select ON answers FOR SELECT USING (
  attempt_id IN (SELECT id FROM attempts WHERE enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid())) OR public.is_admin()
);
CREATE POLICY answers_self_insert ON answers FOR INSERT WITH CHECK (
  attempt_id IN (SELECT id FROM attempts WHERE enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid())) OR public.is_admin()
);
CREATE POLICY answers_self_update ON answers FOR UPDATE USING (
  attempt_id IN (SELECT id FROM attempts WHERE enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid())) OR public.is_admin()
) WITH CHECK (
  attempt_id IN (SELECT id FROM attempts WHERE enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid())) OR public.is_admin()
);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY announcements_select ON announcements FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY announcements_insert ON announcements FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY announcements_update ON announcements FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY announcements_delete ON announcements FOR DELETE USING (public.is_admin());

ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
CREATE POLICY certificates_self ON certificates FOR SELECT USING (
  enrollment_id IN (SELECT id FROM enrollments WHERE user_id = auth.uid()) OR public.is_admin()
);
CREATE POLICY certificates_insert ON certificates FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY certificates_update ON certificates FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY certificates_delete ON certificates FOR DELETE USING (public.is_admin());

ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY analytics_events_insert ON analytics_events FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_admin());
CREATE POLICY analytics_events_select ON analytics_events FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY activity_logs_insert ON activity_logs FOR INSERT WITH CHECK (user_id = auth.uid() OR public.is_admin());
CREATE POLICY activity_logs_select ON activity_logs FOR SELECT USING (public.is_admin());

ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY system_settings_admin ON system_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
