import type { Course, CourseStatus, Lesson, Module } from '@/database/schema';

export type CoursePayload = {
  title: string;
  summary?: string;
  description?: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  status?: CourseStatus;
  created_by: string;
  metadata?: Record<string, unknown>;
};

export type ModulePayload = {
  course_id: string;
  title: string;
  summary?: string;
  position: number;
};

export type LessonPayload = {
  module_id: string;
  title: string;
  summary?: string;
  duration_minutes?: number;
  published: boolean;
  content?: Record<string, unknown>;
};

export async function fetchCourses(createdBy?: string): Promise<Course[]> {
  const search = createdBy ? `?created_by=${encodeURIComponent(createdBy)}` : '';
  const response = await fetch(`/api/lms/courses${search}`);

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to load courses');
  }

  return response.json();
}

export async function fetchModulesForCourse(courseId: string): Promise<Module[]> {
  const response = await fetch(`/api/lms/modules?course_id=${encodeURIComponent(courseId)}`);

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to load modules');
  }

  return response.json();
}

export async function fetchLessonsForModule(moduleId: string): Promise<Lesson[]> {
  const response = await fetch(`/api/lms/lessons?module_id=${encodeURIComponent(moduleId)}`);

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to load lessons');
  }

  return response.json();
}

export async function fetchAllModules(): Promise<Module[]> {
  const response = await fetch('/api/lms/modules');
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to load modules');
  }
  return response.json();
}

export async function fetchAllLessons(): Promise<Lesson[]> {
  const response = await fetch('/api/lms/lessons');
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to load lessons');
  }
  return response.json();
}

export async function createCourse(payload: CoursePayload): Promise<Course> {
  const response = await fetch('/api/lms/courses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to create course');
  }

  return response.json();
}

export async function createModule(payload: ModulePayload): Promise<Module> {
  const response = await fetch('/api/lms/modules', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to create module');
  }

  return response.json();
}

export async function createLesson(payload: LessonPayload): Promise<Lesson> {
  const response = await fetch('/api/lms/lessons', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to create lesson');
  }

  return response.json();
}

export async function updateCourse(
  id: string,
  payload: Partial<Omit<CoursePayload, 'created_by'>>
): Promise<Course> {
  const response = await fetch('/api/lms/courses', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...payload })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update course');
  }
  return response.json();
}

export async function deleteCourse(id: string): Promise<void> {
  const response = await fetch(`/api/lms/courses?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete course');
  }
}

export async function updateModule(
  id: string,
  payload: Partial<Omit<ModulePayload, 'course_id'>>
): Promise<Module> {
  const response = await fetch('/api/lms/modules', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...payload })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update module');
  }
  return response.json();
}

export async function deleteModule(id: string): Promise<void> {
  const response = await fetch(`/api/lms/modules?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete module');
  }
}

export async function updateLesson(
  id: string,
  payload: Partial<Omit<LessonPayload, 'module_id'>> & { position?: number }
): Promise<Lesson> {
  const response = await fetch('/api/lms/lessons', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, ...payload })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to update lesson');
  }
  return response.json();
}

export async function deleteLesson(id: string): Promise<void> {
  const response = await fetch(`/api/lms/lessons?id=${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to delete lesson');
  }
}

export async function uploadLessonAsset(moduleId: string, file: File) {
  const formData = new FormData();
  formData.append('moduleId', moduleId);
  formData.append('file', file);

  const response = await fetch('/api/lms/upload', {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to upload lesson asset');
  }

  return response.json() as Promise<{ path: string; publicUrl: string }>;
}


export async function duplicateCourse(id: string): Promise<{
  course: Course;
  copiedModules: number;
  copiedLessons: number;
}> {
  const response = await fetch('/api/lms/courses/duplicate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.message || 'Unable to duplicate course');
  }
  return response.json();
}
