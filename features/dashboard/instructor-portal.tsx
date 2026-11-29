'use client';

import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import {
  createCourse,
  createLesson,
  createModule,
  fetchCourses,
  fetchLessonsForModule,
  fetchModulesForCourse,
  uploadLessonAsset
} from '@/services/lmsService';
import type { Course, Lesson, Module } from '@/database/schema';

const initialCourseForm = {
  title: '',
  summary: '',
  description: '',
  level: 'beginner' as const,
  status: 'draft' as const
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
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [courseForm, setCourseForm] = useState(initialCourseForm);
  const [moduleForm, setModuleForm] = useState(initialModuleForm);
  const [lessonForm, setLessonForm] = useState(initialLessonForm);
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const userId = session?.user.id;

  const courseCount = courses.length;
  const moduleCount = modules.length;
  const lessonCount = lessons.length;

  useEffect(() => {
    if (!userId) {
      return;
    }

    fetchCourses(userId)
      .then((data) => {
        setCourses(data);
        if (data.length > 0) {
          setSelectedCourseId((current) => (current && data.some((course) => course.id === current) ? current : data[0].id));
        }
      })
      .catch(() => {
        setCourses([]);
      });
  }, [userId]);

  useEffect(() => {
    if (!selectedCourseId) {
      setModules([]);
      setSelectedModuleId('');
      return;
    }

    fetchModulesForCourse(selectedCourseId)
      .then((data) => {
        setModules(data);
        if (data.length > 0) {
          setSelectedModuleId((current) => (current && data.some((mod) => mod.id === current) ? current : data[0].id));
        } else {
          setSelectedModuleId('');
        }
      })
      .catch(() => {
        setModules([]);
        setSelectedModuleId('');
      });
  }, [selectedCourseId]);

  useEffect(() => {
    if (!selectedModuleId) {
      setLessons([]);
      return;
    }

    fetchLessonsForModule(selectedModuleId)
      .then(setLessons)
      .catch(() => {
        setLessons([]);
      });
  }, [selectedModuleId]);

  const selectedCourse = useMemo(() => courses.find((course) => course.id === selectedCourseId), [courses, selectedCourseId]);
  const selectedModule = useMemo(() => modules.find((module) => module.id === selectedModuleId), [modules, selectedModuleId]);

  const handleCreateCourse = async () => {
    if (!userId || !courseForm.title.trim()) {
      return;
    }

    setSaving(true);
    try {
      const created = await createCourse({
        ...courseForm,
        created_by: userId
      });

      setCourses((current) => [created, ...current]);
      setSelectedCourseId(created.id);
      setCourseForm(initialCourseForm);
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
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

      setModules((current) => [...current, created]);
      setSelectedModuleId(created.id);
      setModuleForm(initialModuleForm);
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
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

      setLessons((current) => [...current, created]);
      setLessonForm(initialLessonForm);
      setUploadMessage('Lesson saved successfully.');
    } catch (error) {
      console.error(error);
      setUploadMessage('Unable to save lesson.');
    } finally {
      setSaving(false);
    }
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
              <p className="text-3xl font-semibold text-slate-900">{courseCount}</p>
              <p className="text-sm text-slate-600">Courses created</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-semibold text-slate-900">{moduleCount}</p>
              <p className="text-sm text-slate-600">Modules available</p>
            </div>
            <div className="space-y-2">
              <p className="text-3xl font-semibold text-slate-900">{lessonCount}</p>
              <p className="text-sm text-slate-600">Lessons published</p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Learning paths</CardTitle>
            <CardDescription>Track active workspaces and lesson staging.</CardDescription>
          </CardHeader>
          <div className="space-y-4 px-6 pb-6">
            <div className="rounded-3xl bg-slate-50 px-4 py-4">
              <p className="text-sm text-slate-600">Selected course</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">{selectedCourse?.title ?? 'None selected'}</p>
            </div>
            <div className="rounded-3xl bg-slate-50 px-4 py-4">
              <p className="text-sm text-slate-600">Selected module</p>
              <p className="mt-2 text-lg font-semibold text-slate-900">{selectedModule?.title ?? 'None selected'}</p>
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
              <p className="text-sm text-slate-600">Module completion</p>
              <Progress value={Math.min(100, moduleCount * 10)} label={`${Math.min(100, moduleCount * 10)}%`} />
            </div>
            <div>
              <p className="text-sm text-slate-600">Lesson delivery</p>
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
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-600">
                Course title
                <Input
                  value={courseForm.title}
                  onChange={(event) => setCourseForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Enter course title"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-600">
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
            <label className="space-y-2 text-sm text-slate-600">
              Summary
              <Textarea
                value={courseForm.summary}
                onChange={(event) => setCourseForm((current) => ({ ...current, summary: event.target.value }))}
                placeholder="Short course summary"
              />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              Description
              <Textarea
                value={courseForm.description}
                onChange={(event) => setCourseForm((current) => ({ ...current, description: event.target.value }))}
                placeholder="Extended course description"
              />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-600">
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
            <label className="space-y-2 text-sm text-slate-600">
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

            <label className="space-y-2 text-sm text-slate-600">
              Module title
              <Input
                value={moduleForm.title}
                onChange={(event) => setModuleForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="New module title"
              />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-600">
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
            <label className="space-y-2 text-sm text-slate-600">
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
            <label className="space-y-2 text-sm text-slate-600">
              Lesson title
              <Input
                value={lessonForm.title}
                onChange={(event) => setLessonForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="New lesson title"
              />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              Lesson summary
              <Textarea
                value={lessonForm.summary}
                onChange={(event) => setLessonForm((current) => ({ ...current, summary: event.target.value }))}
                placeholder="Lesson overview"
              />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-600">
                Estimated duration
                <Input
                  type="number"
                  min={1}
                  value={lessonForm.duration_minutes}
                  onChange={(event) => setLessonForm((current) => ({ ...current, duration_minutes: Number(event.target.value) }))}
                />
              </label>
              <label className="space-y-2 text-sm text-slate-600">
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
            <label className="space-y-2 text-sm text-slate-600">
              Asset title
              <Input
                value={lessonForm.assetTitle}
                onChange={(event) => setLessonForm((current) => ({ ...current, assetTitle: event.target.value }))}
                placeholder="Name the uploaded asset"
              />
            </label>
            <label className="space-y-2 text-sm text-slate-600">
              Source URL
              <Input
                value={lessonForm.sourceUrl}
                onChange={(event) => setLessonForm((current) => ({ ...current, sourceUrl: event.target.value }))}
                placeholder="Copy a hosted file link or leave blank to upload"
              />
            </label>
            <div className="space-y-4 rounded-3xl bg-slate-50 p-4">
              <p className="text-sm text-slate-600">Upload a file for this lesson</p>
              <input type="file" accept="*/*" onChange={handleFileChange} disabled={uploading || !selectedModuleId} />
              {uploading ? <p className="text-sm text-slate-500">Uploading asset…</p> : null}
              <div className="flex items-center justify-between gap-4">
                <label className="flex items-center gap-3 text-sm text-slate-600">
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
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Course structure</CardTitle>
          <CardDescription>Review courses, modules, and lessons stored in the learning system.</CardDescription>
        </CardHeader>
        <div className="overflow-hidden px-6 pb-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Modules</TableHead>
                <TableHead>Lessons</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {courses.map((course) => {
                const courseModules = modules.filter((module) => module.course_id === course.id);
                const courseLessons = courseModules.reduce((count, module) => {
                  return count + lessons.filter((lesson) => lesson.module_id === module.id).length;
                }, 0);

                return (
                  <TableRow key={course.id}>
                    <TableCell>{course.title}</TableCell>
                    <TableCell>{courseModules.length}</TableCell>
                    <TableCell>{courseLessons}</TableCell>
                    <TableCell>
                      <Badge variant={course.status === 'published' ? 'success' : 'secondary'}>{course.status}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
              {courses.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-sm text-slate-500">
                    No instructor courses created yet.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
      </Card>
    </section>
  );
}
