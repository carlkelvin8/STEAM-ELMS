'use client';

import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { BookOpen, Copy, Lock, Pencil, SearchX, Trash2 } from 'lucide-react';
import { EmptyState, Skeleton } from '@/components/skeleton';
import { resolveCourseUnlockPolicy } from '@/lib/moduleUnlock';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { LessonMaterials } from '@/features/dashboard/lesson-materials';
import {
  createCourse,
  createLesson,
  createModule,
  deleteCourse,
  deleteLesson,
  deleteModule,
  duplicateCourse,
  fetchAllLessons,
  fetchAllModules,
  fetchCourses,
  updateCourse,
  updateLesson,
  updateModule,
  uploadLessonAsset
} from '@/services/lmsService';
import type { Course, CourseStatus, Lesson, Module } from '@/database/schema';

const initialCourseForm: {
  title: string;
  summary: string;
  description: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  status: CourseStatus;
  sequentialUnlock: boolean;
  requireQuizPass: boolean;
} = {
  title: '',
  summary: '',
  description: '',
  level: 'beginner',
  status: 'draft',
  sequentialUnlock: false,
  requireQuizPass: false
};

const initialModuleForm = {
  title: '',
  summary: '',
  position: 1
};

const initialLessonForm = {
  title: '',
  summary: '',
  duration_minutes: 15,
  published: false,
  contentType: 'video',
  assetTitle: '',
  sourceUrl: ''
};

const contentTypeOptions = [
  { value: 'video', label: 'Video' },
  { value: 'document', label: 'Document' },
  { value: 'presentation', label: 'Presentation' },
  { value: 'resource', label: 'Downloadable file' }
] as const;

export function InstructorPortal() {
  const { session } = useSupabaseAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [allModules, setAllModules] = useState<Module[]>([]);
  const [allLessons, setAllLessons] = useState<Lesson[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [courseForm, setCourseForm] = useState(initialCourseForm);
  const [moduleForm, setModuleForm] = useState(initialModuleForm);
  const [lessonForm, setLessonForm] = useState(initialLessonForm);
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ label: string; onConfirm: () => Promise<void> } | null>(null);
  const [courseSearch, setCourseSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CourseStatus>('all');
  const [loadingCourses, setLoadingCourses] = useState(true);

  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) {
      setLoadingCourses(false);
      return;
    }

    setLoadingCourses(true);
    Promise.all([fetchCourses(userId), fetchAllModules(), fetchAllLessons()])
      .then(([courseList, moduleList, lessonList]) => {
        setCourses(courseList);
        setAllModules(moduleList);
        setAllLessons(lessonList);
        if (courseList.length > 0) {
          setSelectedCourseId((current) =>
            current && courseList.some((course) => course.id === current) ? current : courseList[0].id
          );
        }
      })
      .catch(() => {
        setCourses([]);
        setAllModules([]);
        setAllLessons([]);
      })
      .finally(() => {
        setLoadingCourses(false);
      });
  }, [userId]);

  const modules = useMemo(
    () =>
      allModules
        .filter((m) => m.course_id === selectedCourseId)
        .sort((a, b) => a.position - b.position),
    [allModules, selectedCourseId]
  );

  useEffect(() => {
    if (!selectedCourseId || modules.length === 0) {
      setSelectedModuleId('');
      return;
    }
    setSelectedModuleId((current) =>
      current && modules.some((m) => m.id === current) ? current : modules[0].id
    );
  }, [selectedCourseId, modules]);

  const lessons = useMemo(
    () =>
      allLessons
        .filter((l) => l.module_id === selectedModuleId)
        .sort((a, b) => a.position - b.position),
    [allLessons, selectedModuleId]
  );

  const instructorCourseIds = useMemo(() => new Set(courses.map((c) => c.id)), [courses]);
  const instructorModules = useMemo(
    () => allModules.filter((m) => instructorCourseIds.has(m.course_id)),
    [allModules, instructorCourseIds]
  );
  const instructorModuleIds = useMemo(
    () => new Set(instructorModules.map((m) => m.id)),
    [instructorModules]
  );
  const instructorLessons = useMemo(
    () => allLessons.filter((l) => instructorModuleIds.has(l.module_id)),
    [allLessons, instructorModuleIds]
  );

  const courseCount = courses.length;
  const moduleCount = instructorModules.length;
  const lessonCount = instructorLessons.length;

  const selectedCourse = useMemo(
    () => courses.find((course) => course.id === selectedCourseId),
    [courses, selectedCourseId]
  );
  const selectedModule = useMemo(
    () => modules.find((module) => module.id === selectedModuleId),
    [modules, selectedModuleId]
  );

  const handleCreateCourse = async () => {
    if (!userId || !courseForm.title.trim()) {
      return;
    }

    setSaving(true);
    try {
      const created = await createCourse({
        title: courseForm.title,
        summary: courseForm.summary,
        description: courseForm.description,
        level: courseForm.level,
        status: courseForm.status,
        created_by: userId,
        metadata: {
          sequential_unlock: courseForm.sequentialUnlock,
          require_quiz_pass: courseForm.requireQuizPass,
          min_quiz_score: 70
        }
      });

      setCourses((current) => [created, ...current]);
      setSelectedCourseId(created.id);
      setCourseForm(initialCourseForm);
      setUploadMessage(`Course "${created.title}" created.`);
    } catch (error) {
      console.error(error);
      setUploadMessage((error as Error)?.message ?? 'Unable to create course.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCourseEdit = async () => {
    if (!editingCourse || !editingCourse.title.trim()) return;
    setSaving(true);
    try {
      const updated = await updateCourse(editingCourse.id, {
        title: editingCourse.title,
        summary: editingCourse.summary ?? '',
        description: editingCourse.description ?? '',
        level: editingCourse.level,
        status: editingCourse.status,
        metadata: {
          ...(editingCourse.metadata ?? {}),
          sequential_unlock: Boolean(editingCourse.metadata?.sequential_unlock),
          require_quiz_pass: Boolean(editingCourse.metadata?.require_quiz_pass),
          min_quiz_score: Number(editingCourse.metadata?.min_quiz_score ?? 70)
        }
      });
      setCourses((current) => current.map((c) => (c.id === updated.id ? updated : c)));
      setEditingCourse(null);
      setUploadMessage(`Course "${updated.title}" updated.`);
    } catch (error) {
      setUploadMessage((error as Error)?.message ?? 'Unable to update course.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicateCourse = async (course: Course) => {
    setSaving(true);
    try {
      const { course: cloned, copiedModules, copiedLessons } = await duplicateCourse(course.id);
      const [refreshedCourses, refreshedModules, refreshedLessons] = await Promise.all([
        fetchCourses(userId),
        fetchAllModules(),
        fetchAllLessons()
      ]);
      setCourses(refreshedCourses);
      setAllModules(refreshedModules);
      setAllLessons(refreshedLessons);
      setSelectedCourseId(cloned.id);
      setUploadMessage(
        `Duplicated "${course.title}" as "${cloned.title}" (${copiedModules} modules, ${copiedLessons} lessons).`
      );
    } catch (error) {
      setUploadMessage((error as Error)?.message ?? 'Unable to duplicate course.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = (course: Course) => {
    setPendingDelete({
      label: `course "${course.title}" and its modules/lessons`,
      onConfirm: async () => {
        setSaving(true);
        try {
          await deleteCourse(course.id);
          const removedModuleIds = new Set(
            allModules.filter((m) => m.course_id === course.id).map((m) => m.id)
          );
          setCourses((current) => {
            const next = current.filter((c) => c.id !== course.id);
            if (selectedCourseId === course.id) {
              setSelectedCourseId(next[0]?.id ?? '');
            }
            return next;
          });
          setAllModules((current) => current.filter((m) => m.course_id !== course.id));
          setAllLessons((current) => current.filter((l) => !removedModuleIds.has(l.module_id)));
          setUploadMessage(`Course "${course.title}" deleted.`);
        } catch (error) {
          setUploadMessage((error as Error)?.message ?? 'Unable to delete course.');
        } finally {
          setSaving(false);
        }
      }
    });
  };

  const handleCreateModule = async () => {
    if (!selectedCourseId || !moduleForm.title.trim()) {
      return;
    }

    setSaving(true);
    try {
      const created = await createModule({
        ...moduleForm,
        course_id: selectedCourseId
      });

      setAllModules((current) => [...current, created]);
      setSelectedModuleId(created.id);
      setModuleForm(initialModuleForm);
      setUploadMessage(`Module "${created.title}" added.`);
    } catch (error) {
      console.error(error);
      setUploadMessage((error as Error)?.message ?? 'Unable to add module.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveModuleEdit = async () => {
    if (!editingModule || !editingModule.title.trim()) return;
    setSaving(true);
    try {
      const updated = await updateModule(editingModule.id, {
        title: editingModule.title,
        summary: editingModule.summary ?? '',
        position: editingModule.position
      });
      setAllModules((current) => current.map((m) => (m.id === updated.id ? updated : m)));
      setEditingModule(null);
      setUploadMessage(`Module "${updated.title}" updated.`);
    } catch (error) {
      setUploadMessage((error as Error)?.message ?? 'Unable to update module.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteModule = (mod: Module) => {
    setPendingDelete({
      label: `module "${mod.title}" and its lessons`,
      onConfirm: async () => {
        setSaving(true);
        try {
          await deleteModule(mod.id);
          setAllModules((current) => current.filter((m) => m.id !== mod.id));
          setAllLessons((current) => current.filter((l) => l.module_id !== mod.id));
          setUploadMessage(`Module "${mod.title}" deleted.`);
        } catch (error) {
          setUploadMessage((error as Error)?.message ?? 'Unable to delete module.');
        } finally {
          setSaving(false);
        }
      }
    });
  };

  const handleCreateLesson = async () => {
    if (!selectedModuleId || !lessonForm.title.trim()) {
      return;
    }

    setSaving(true);
    try {
      const content = {
        type: lessonForm.contentType,
        title: lessonForm.assetTitle || lessonForm.title,
        source_url: lessonForm.sourceUrl,
        metadata: {
          created_by: userId,
          content_type: lessonForm.contentType
        }
      };

      const created = await createLesson({
        module_id: selectedModuleId,
        title: lessonForm.title,
        summary: lessonForm.summary,
        duration_minutes: lessonForm.duration_minutes,
        published: lessonForm.published,
        content
      });

      setAllLessons((current) => [...current, created]);
      setLessonForm(initialLessonForm);
      setUploadMessage('Lesson saved successfully.');
    } catch (error) {
      console.error(error);
      setUploadMessage('Unable to save lesson.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLessonEdit = async () => {
    if (!editingLesson || !editingLesson.title.trim()) return;
    setSaving(true);
    try {
      const updated = await updateLesson(editingLesson.id, {
        title: editingLesson.title,
        summary: editingLesson.summary ?? '',
        duration_minutes: editingLesson.duration_minutes ?? 15,
        published: Boolean(editingLesson.published)
      });
      setAllLessons((current) => current.map((l) => (l.id === updated.id ? updated : l)));
      setEditingLesson(null);
      setUploadMessage(`Lesson "${updated.title}" updated.`);
    } catch (error) {
      setUploadMessage((error as Error)?.message ?? 'Unable to update lesson.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLesson = (lesson: Lesson) => {
    setPendingDelete({
      label: `lesson "${lesson.title}"`,
      onConfirm: async () => {
        setSaving(true);
        try {
          await deleteLesson(lesson.id);
          setAllLessons((current) => current.filter((l) => l.id !== lesson.id));
          setUploadMessage(`Lesson "${lesson.title}" deleted.`);
        } catch (error) {
          setUploadMessage((error as Error)?.message ?? 'Unable to delete lesson.');
        } finally {
          setSaving(false);
        }
      }
    });
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedModuleId) {
      return;
    }

    setUploading(true);
    setUploadMessage('Uploading asset...');

    try {
      const result = await uploadLessonAsset(selectedModuleId, file);
      setLessonForm((current) => ({ ...current, sourceUrl: result.publicUrl, assetTitle: file.name }));
      setUploadMessage('Asset uploaded successfully.');
    } catch (error) {
      console.error(error);
      setUploadMessage('Upload failed. Check bucket configuration and file permissions.');
    } finally {
      setUploading(false);
    }
  };

  if (!session) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Instructor tools</CardTitle>
          <CardDescription>Please sign in to manage courses and lessons.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <section className="space-y-10" id="instructor-portal">
      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Course builder</CardTitle>
            <CardDescription>Design courses, modules, and lessons with multimedia support.</CardDescription>
          </CardHeader>
          <div className="space-y-4 px-6 pb-6">
            <div className="space-y-2">
              <p className="text-3xl font-semibold text-strong">{courseCount}</p>
              <p className="text-sm text-muted">Courses created</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-semibold text-strong">{moduleCount}</p>
              <p className="text-sm text-muted">Modules available</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-semibold text-strong">{lessonCount}</p>
              <p className="text-sm text-muted">Lessons created</p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Learning paths</CardTitle>
            <CardDescription>Track active workspaces and lesson staging.</CardDescription>
          </CardHeader>
          <div className="space-y-4 px-6 pb-6">
            <div className="rounded-3xl bg-body-tertiary px-4 py-4">
              <p className="text-sm text-muted">Selected course</p>
              <p className="mt-2 text-lg font-semibold text-strong">{selectedCourse?.title ?? 'None selected'}</p>
            </div>
            <div className="rounded-3xl bg-body-tertiary px-4 py-4">
              <p className="text-sm text-muted">Selected module</p>
              <p className="mt-2 text-lg font-semibold text-strong">{selectedModule?.title ?? 'None selected'}</p>
            </div>
            {uploadMessage ? <Badge variant="secondary">{uploadMessage}</Badge> : null}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Course progress</CardTitle>
            <CardDescription>Keep learner experience aligned with delivery plans.</CardDescription>
          </CardHeader>
          <div className="space-y-4 px-6 pb-6">
            <div>
              <p className="text-sm text-muted">Module completion</p>
              <Progress value={Math.min(100, moduleCount * 10)} label={`${Math.min(100, moduleCount * 10)}%`} />
            </div>
            <div>
              <p className="text-sm text-muted">Lesson delivery</p>
              <Progress value={Math.min(100, lessonCount * 8)} label={`${Math.min(100, lessonCount * 8)}%`} />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Course creation</CardTitle>
            <CardDescription>Create a new course with summary, level, and draft status.</CardDescription>
          </CardHeader>
          <div className="space-y-6 px-6 pb-6">
            <div className="rounded-3 border p-3 d-grid gap-2">
              <p className="small fw-semibold text-strong mb-0 d-flex align-items-center gap-1">
                <Lock size={13} /> Module Prerequisites & Drip Unlock
              </p>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={courseForm.sequentialUnlock}
                  onChange={(event) =>
                    setCourseForm((current) => ({ ...current, sequentialUnlock: event.target.checked }))
                  }
                />
                Require sequential module completion (Module 1 before Module 2)
              </label>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={courseForm.requireQuizPass}
                  onChange={(event) =>
                    setCourseForm((current) => ({ ...current, requireQuizPass: event.target.checked }))
                  }
                />
                Require passing a course quiz (&gt;= 70%) to unlock next modules
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-muted">
                Course title
                <Input
                  value={courseForm.title}
                  onChange={(event) => setCourseForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Enter course title"
                />
              </label>
              <label className="space-y-2 text-sm text-muted">
                Level
                <Select
                  value={courseForm.level}
                  onChange={(event) => setCourseForm((current) => ({ ...current, level: event.target.value as typeof current.level }))}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
              </label>
            </div>
            <label className="space-y-2 text-sm text-muted">
              Summary
              <Textarea
                value={courseForm.summary}
                onChange={(event) => setCourseForm((current) => ({ ...current, summary: event.target.value }))}
                placeholder="Short course summary"
              />
            </label>
            <label className="space-y-2 text-sm text-muted">
              Description
              <Textarea
                value={courseForm.description}
                onChange={(event) => setCourseForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="Extended course description"
              />
            </label>
            <div className="rounded-3 border p-3 d-grid gap-2">
              <p className="small fw-semibold text-strong mb-0 d-flex align-items-center gap-1">
                <Lock size={13} /> Module Prerequisites & Drip Unlock
              </p>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={courseForm.sequentialUnlock}
                  onChange={(event) =>
                    setCourseForm((current) => ({ ...current, sequentialUnlock: event.target.checked }))
                  }
                />
                Require sequential module completion (Module 1 before Module 2)
              </label>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={courseForm.requireQuizPass}
                  onChange={(event) =>
                    setCourseForm((current) => ({ ...current, requireQuizPass: event.target.checked }))
                  }
                />
                Require passing a course quiz (&gt;= 70%) to unlock next modules
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-muted">
                Status
                <Select
                  value={courseForm.status}
                  onChange={(event) => setCourseForm((current) => ({ ...current, status: event.target.value as typeof current.status }))}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </Select>
              </label>
              <div className="flex items-end justify-end">
                <Button onClick={handleCreateCourse} disabled={saving || !courseForm.title.trim()}>
                  {saving ? 'Saving …' : 'Create course'}
                </Button>
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Module & lesson management</CardTitle>
            <CardDescription>Organize content and attach multimedia assets for each lesson.</CardDescription>
          </CardHeader>
          <div className="space-y-6 px-6 pb-6">
            <label className="space-y-2 text-sm text-muted">
              Choose course
              <Select value={selectedCourseId} onChange={(event) => setSelectedCourseId(event.target.value)}>
                <option value="">Select a course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </Select>
            </label>

            <label className="space-y-2 text-sm text-muted">
              Module title
              <Input
                value={moduleForm.title}
                onChange={(event) => setModuleForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="New module title"
              />
            </label>
            <div className="rounded-3 border p-3 d-grid gap-2">
              <p className="small fw-semibold text-strong mb-0 d-flex align-items-center gap-1">
                <Lock size={13} /> Module Prerequisites & Drip Unlock
              </p>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={courseForm.sequentialUnlock}
                  onChange={(event) =>
                    setCourseForm((current) => ({ ...current, sequentialUnlock: event.target.checked }))
                  }
                />
                Require sequential module completion (Module 1 before Module 2)
              </label>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={courseForm.requireQuizPass}
                  onChange={(event) =>
                    setCourseForm((current) => ({ ...current, requireQuizPass: event.target.checked }))
                  }
                />
                Require passing a course quiz (&gt;= 70%) to unlock next modules
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-muted">
                Module position
                <Input
                  type="number"
                  min={1}
                  value={moduleForm.position}
                  onChange={(event) => setModuleForm((current) => ({ ...current, position: Number(event.target.value) }))}
                />
              </label>
              <div className="flex items-end justify-end">
                <Button onClick={handleCreateModule} disabled={saving || !selectedCourseId || !moduleForm.title.trim()}>
                  {saving ? 'Saving …' : 'Add module'}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="space-y-2 text-sm text-muted block">
                Choose module
                <Select value={selectedModuleId} onChange={(event) => setSelectedModuleId(event.target.value)}>
                  <option value="">Select a module</option>
                  {modules.map((module) => (
                    <option key={module.id} value={module.id}>
                      {module.title}
                    </option>
                  ))}
                </Select>
              </label>
              {selectedModule ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingModule(selectedModule)}
                  >
                    <Pencil size={13} className="me-1" /> Edit module
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteModule(selectedModule)}
                    disabled={saving}
                  >
                    <Trash2 size={13} className="me-1" /> Delete module
                  </Button>
                </div>
              ) : null}
            </div>

            <label className="space-y-2 text-sm text-muted">
              Lesson title
              <Input
                value={lessonForm.title}
                onChange={(event) => setLessonForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="New lesson title"
              />
            </label>
            <label className="space-y-2 text-sm text-muted">
              Lesson summary
              <Textarea
                value={lessonForm.summary}
                onChange={(event) => setLessonForm((current) => ({ ...current, summary: event.target.value }))}
                placeholder="Lesson overview"
              />
            </label>
            <div className="rounded-3 border p-3 d-grid gap-2">
              <p className="small fw-semibold text-strong mb-0 d-flex align-items-center gap-1">
                <Lock size={13} /> Module Prerequisites & Drip Unlock
              </p>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={courseForm.sequentialUnlock}
                  onChange={(event) =>
                    setCourseForm((current) => ({ ...current, sequentialUnlock: event.target.checked }))
                  }
                />
                Require sequential module completion (Module 1 before Module 2)
              </label>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={courseForm.requireQuizPass}
                  onChange={(event) =>
                    setCourseForm((current) => ({ ...current, requireQuizPass: event.target.checked }))
                  }
                />
                Require passing a course quiz (&gt;= 70%) to unlock next modules
              </label>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-muted">
                Estimated duration
                <Input
                  type="number"
                  min={1}
                  value={lessonForm.duration_minutes}
                  onChange={(event) => setLessonForm((current) => ({ ...current, duration_minutes: Number(event.target.value) }))}
                />
              </label>
              <label className="space-y-2 text-sm text-muted">
                Content type
                <Select
                  value={lessonForm.contentType}
                  onChange={(event) => setLessonForm((current) => ({ ...current, contentType: event.target.value as typeof current.contentType }))}
                >
                  {contentTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </label>
            </div>
            <label className="space-y-2 text-sm text-muted">
              Asset title
              <Input
                value={lessonForm.assetTitle}
                onChange={(event) => setLessonForm((current) => ({ ...current, assetTitle: event.target.value }))}
                placeholder="Name the uploaded asset"
              />
            </label>
            <label className="space-y-2 text-sm text-muted">
              Source URL
              <Input
                value={lessonForm.sourceUrl}
                onChange={(event) => setLessonForm((current) => ({ ...current, sourceUrl: event.target.value }))}
                placeholder="Copy a hosted file link or leave blank to upload"
              />
            </label>
            <div className="space-y-4 rounded-3xl bg-body-tertiary p-4">
              <p className="text-sm text-muted">Upload a file for this lesson</p>
              <input type="file" accept="*/*" onChange={handleFileChange} disabled={uploading || !selectedModuleId} />
              {uploading ? <p className="text-sm text-muted">Uploading asset…</p> : null}
              <div className="flex items-center justify-between gap-4">
                <label className="flex items-center gap-3 text-sm text-muted">
                  <input
                    type="checkbox"
                    checked={lessonForm.published}
                    onChange={(event) => setLessonForm((current) => ({ ...current, published: event.target.checked }))}
                  />
                  Published
                </label>
                <Button onClick={handleCreateLesson} disabled={saving || !selectedModuleId || !lessonForm.title.trim()}>
                  {saving ? 'Saving …' : 'Create lesson'}
                </Button>
              </div>
            </div>

            {lessons.length > 0 ? (
              <div className="space-y-2 pt-2">
                <p className="text-sm fw-semibold text-strong mb-1">Lessons in {selectedModule?.title}</p>
                {lessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="d-flex align-items-center justify-content-between gap-2 rounded-3 border p-2 px-3"
                  >
                    <div className="min-w-0">
                      <p className="small fw-semibold mb-0 text-truncate">{lesson.title}</p>
                      <p className="text-muted mb-0" style={{ fontSize: '0.75rem' }}>
                        {lesson.duration_minutes ?? 15} min · {lesson.published ? 'Published' : 'Draft'}
                      </p>
                    </div>
                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${lesson.title}`}
                        onClick={() => setEditingLesson(lesson)}
                      >
                        <Pencil size={13} />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${lesson.title}`}
                        onClick={() => handleDeleteLesson(lesson)}
                        disabled={saving}
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Course structure</CardTitle>
          <CardDescription>Review, edit, or delete courses, modules, and lessons stored in the learning system.</CardDescription>
        </CardHeader>
        <div className="overflow-hidden px-6 pb-6">
          <div className="d-flex flex-wrap gap-2 mb-3">
            <Input
              value={courseSearch}
              onChange={(e) => setCourseSearch(e.target.value)}
              placeholder="Search courses by title..."
              aria-label="Search instructor courses"
              style={{ maxWidth: 260 }}
            />
            <div style={{ minWidth: 150 }}>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                aria-label="Filter courses by status"
              >
                <option value="all">All statuses</option>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Modules</TableHead>
                <TableHead>Lessons</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-end">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingCourses ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <TableRow key={`course-skeleton-${index}`}>
                    <TableCell>
                      <Skeleton width="65%" height={16} />
                    </TableCell>
                    <TableCell>
                      <Skeleton width={28} height={16} />
                    </TableCell>
                    <TableCell>
                      <Skeleton width={28} height={16} />
                    </TableCell>
                    <TableCell>
                      <Skeleton width={68} height={22} />
                    </TableCell>
                    <TableCell className="text-end">
                      <Skeleton width={120} height={26} />
                    </TableCell>
                  </TableRow>
                ))
              ) : (() => {
                const filteredCourses = courses.filter((course) => {
                  const matchesStatus = statusFilter === 'all' || course.status === statusFilter;
                  const q = courseSearch.trim().toLowerCase();
                  const matchesQuery = !q || course.title.toLowerCase().includes(q);
                  return matchesStatus && matchesQuery;
                });

                if (courses.length === 0) {
                  return (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <EmptyState
                          icon={BookOpen}
                          title="No instructor courses created yet"
                          description="Create your first course above to start building modules and lessons."
                        />
                      </TableCell>
                    </TableRow>
                  );
                }

                if (filteredCourses.length === 0) {
                  return (
                    <TableRow>
                      <TableCell colSpan={5}>
                        <EmptyState
                          icon={SearchX}
                          title="No courses match your filters"
                          description="Try clearing your search query or switching the status filter."
                          action={
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setCourseSearch('');
                                setStatusFilter('all');
                              }}
                            >
                              Clear filters
                            </Button>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  );
                }

                return filteredCourses.map((course) => {
                  const courseModules = allModules.filter((module) => module.course_id === course.id);
                  const courseModuleIds = new Set(courseModules.map((m) => m.id));
                  const courseLessons = allLessons.filter((lesson) => courseModuleIds.has(lesson.module_id));

                  return (
                    <TableRow key={course.id}>
                      <TableCell>
                        <button
                          type="button"
                          className="btn btn-link p-0 text-start fw-semibold text-decoration-none"
                          onClick={() => setSelectedCourseId(course.id)}
                        >
                          {course.title}
                        </button>
                        {(() => {
                          const policy = resolveCourseUnlockPolicy(course.metadata);
                          if (!policy.sequentialUnlock && !policy.requireQuizPass) return null;
                          return (
                            <div className="d-flex flex-wrap gap-1 mt-1">
                              {policy.sequentialUnlock ? (
                                <Badge variant="secondary">Sequential</Badge>
                              ) : null}
                              {policy.requireQuizPass ? (
                                <Badge variant="secondary">Quiz &gt;= {policy.minQuizScore}%</Badge>
                              ) : null}
                            </div>
                          );
                        })()}
                      </TableCell>
                      <TableCell>{courseModules.length}</TableCell>
                      <TableCell>{courseLessons.length}</TableCell>
                      <TableCell>
                        <Badge variant={course.status === 'published' ? 'success' : 'secondary'}>{course.status}</Badge>
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Duplicate ${course.title}`}
                            onClick={() => handleDuplicateCourse(course)}
                            disabled={saving}
                          >
                            <Copy size={14} /> Clone
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Edit ${course.title}`}
                            onClick={() => setEditingCourse(course)}
                          >
                            <Pencil size={14} /> Edit
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`Delete ${course.title}`}
                            onClick={() => handleDeleteCourse(course)}
                            disabled={saving}
                          >
                            <Trash2 size={14} /> Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                });
              })()}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog
        open={Boolean(editingCourse)}
        onOpenChange={(open) => {
          if (!open) setEditingCourse(null);
        }}
        title="Edit course"
      >
        {editingCourse ? (
          <div className="d-grid gap-3">
            <label className="small text-muted">
              Course title
              <Input
                value={editingCourse.title}
                onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
              />
            </label>
            <label className="small text-muted">
              Summary
              <Textarea
                value={editingCourse.summary ?? ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, summary: e.target.value })}
              />
            </label>
            <div className="row g-3">
              <div className="col-6">
                <label className="small text-muted d-block">
                  Level
                  <Select
                    value={editingCourse.level}
                    onChange={(e) =>
                      setEditingCourse({
                        ...editingCourse,
                        level: e.target.value as Course['level']
                      })
                    }
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </Select>
                </label>
              </div>
              <div className="col-6">
                <label className="small text-muted d-block">
                  Status
                  <Select
                    value={editingCourse.status}
                    onChange={(e) =>
                      setEditingCourse({
                        ...editingCourse,
                        status: e.target.value as CourseStatus
                      })
                    }
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                    <option value="archived">Archived</option>
                  </Select>
                </label>
              </div>
            </div>
            <div className="rounded-3 border p-3 d-grid gap-2">
              <p className="small fw-semibold text-strong mb-0 d-flex align-items-center gap-1">
                <Lock size={13} /> Module Prerequisites
              </p>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={Boolean(editingCourse.metadata?.sequential_unlock)}
                  onChange={(e) =>
                    setEditingCourse({
                      ...editingCourse,
                      metadata: {
                        ...(editingCourse.metadata ?? {}),
                        sequential_unlock: e.target.checked
                      }
                    })
                  }
                />
                Require sequential module completion (Module 1 before Module 2)
              </label>
              <label className="d-flex align-items-center gap-2 small text-muted mb-0">
                <input
                  type="checkbox"
                  checked={Boolean(editingCourse.metadata?.require_quiz_pass)}
                  onChange={(e) =>
                    setEditingCourse({
                      ...editingCourse,
                      metadata: {
                        ...(editingCourse.metadata ?? {}),
                        require_quiz_pass: e.target.checked
                      }
                    })
                  }
                />
                Require passing a course quiz (&gt;= 70%) to unlock next modules
              </label>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-2">
              <Button variant="ghost" onClick={() => setEditingCourse(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveCourseEdit} disabled={saving || !editingCourse.title.trim()}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(editingModule)}
        onOpenChange={(open) => {
          if (!open) setEditingModule(null);
        }}
        title="Edit module"
      >
        {editingModule ? (
          <div className="d-grid gap-3">
            <label className="small text-muted">
              Module title
              <Input
                value={editingModule.title}
                onChange={(e) => setEditingModule({ ...editingModule, title: e.target.value })}
              />
            </label>
            <label className="small text-muted">
              Summary
              <Textarea
                value={editingModule.summary ?? ''}
                onChange={(e) => setEditingModule({ ...editingModule, summary: e.target.value })}
              />
            </label>
            <label className="small text-muted">
              Position
              <Input
                type="number"
                min={1}
                value={editingModule.position}
                onChange={(e) =>
                  setEditingModule({ ...editingModule, position: Number(e.target.value) })
                }
              />
            </label>
            <div className="d-flex justify-content-end gap-2 mt-2">
              <Button variant="ghost" onClick={() => setEditingModule(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveModuleEdit} disabled={saving || !editingModule.title.trim()}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(editingLesson)}
        onOpenChange={(open) => {
          if (!open) setEditingLesson(null);
        }}
        title="Edit lesson"
      >
        {editingLesson ? (
          <div className="d-grid gap-3">
            <label className="small text-muted">
              Lesson title
              <Input
                value={editingLesson.title}
                onChange={(e) => setEditingLesson({ ...editingLesson, title: e.target.value })}
              />
            </label>
            <label className="small text-muted">
              Summary
              <Textarea
                value={editingLesson.summary ?? ''}
                onChange={(e) => setEditingLesson({ ...editingLesson, summary: e.target.value })}
              />
            </label>
            <div className="row g-3 align-items-center">
              <div className="col-6">
                <label className="small text-muted d-block">
                  Duration (minutes)
                  <Input
                    type="number"
                    min={1}
                    value={editingLesson.duration_minutes ?? 15}
                    onChange={(e) =>
                      setEditingLesson({
                        ...editingLesson,
                        duration_minutes: Number(e.target.value)
                      })
                    }
                  />
                </label>
              </div>
              <div className="col-6">
                <label className="d-flex align-items-center gap-2 small text-muted mt-3">
                  <input
                    type="checkbox"
                    checked={Boolean(editingLesson.published)}
                    onChange={(e) =>
                      setEditingLesson({ ...editingLesson, published: e.target.checked })
                    }
                  />
                  Published
                </label>
              </div>
            </div>
            <div className="d-flex justify-content-end gap-2 mt-2">
              <Button variant="ghost" onClick={() => setEditingLesson(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveLessonEdit} disabled={saving || !editingLesson.title.trim()}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
            <LessonMaterials lessonId={editingLesson.id} canEdit={true} />
          </div>
        ) : null}
      </Dialog>
      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Confirm deletion"
        description="This action cannot be undone."
      >
        <div className="d-grid gap-3">
          <p className="small mb-0">
            Are you sure you want to delete <strong>{pendingDelete?.label}</strong>?
          </p>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="ghost" onClick={() => setPendingDelete(null)} disabled={saving}>
              Cancel
            </Button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={saving}
              onClick={async () => {
                if (!pendingDelete) return;
                const action = pendingDelete.onConfirm;
                setPendingDelete(null);
                await action();
              }}
            >
              {saving ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
