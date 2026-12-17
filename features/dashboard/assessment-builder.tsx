'use client';

import { useEffect, useMemo, useState } from 'react';
import { Copy, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createAssessment,
  createQuestion,
  deleteAssessment,
  deleteQuestion,
  duplicateAssessment,
  fetchAssessments,
  fetchQuestions,
  fetchQuestionBanks,
  updateAssessment,
  updateQuestion
} from '@/services/assessmentService';
import { fetchCourses } from '@/services/lmsService';
import { resolveQuizTimeLimitMinutes } from '@/lib/quizTimer';
import type { Assessment, AssessmentType, Course, Question, QuestionType } from '@/database/schema';

const questionTypes = [
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'short_answer', label: 'Short answer' },
  { value: 'boolean', label: 'True / False' }
] as const;

function defaultDueDate(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

export function AssessmentBuilder({ userId, allowAllCourses = false }: { userId: string; allowAllCourses?: boolean }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [assessmentForm, setAssessmentForm] = useState<{
    title: string;
    assessment_type: AssessmentType;
    due_date: string;
    max_attempts: number;
    passing_score: number;
    time_limit_minutes: string;
    published: boolean;
    bank: string;
  }>({
    title: '',
    assessment_type: 'quiz',
    due_date: defaultDueDate(),
    max_attempts: 1,
    passing_score: 70,
    time_limit_minutes: '',
    published: true,
    bank: ''
  });
  const [questionForm, setQuestionForm] = useState<{
    prompt: string;
    question_type: QuestionType;
    choices: string[];
    correct_answer: string;
    points: number;
    bank: string;
    position: number;
  }>({
    prompt: '',
    question_type: 'multiple_choice',
    choices: ['', ''],
    correct_answer: '',
    points: 10,
    bank: '',
    position: 1
  });
  const [banks, setBanks] = useState<string[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedAssessmentId, setSelectedAssessmentId] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const [editingAssessment, setEditingAssessment] = useState<Assessment | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ label: string; onConfirm: () => Promise<void> } | null>(null);

  useEffect(() => {
    async function load() {
      setStatusMessage('Loading builder data…');
      try {
        const ownerScope = allowAllCourses ? undefined : userId;
        const [courseList, assessmentList, bankList] = await Promise.all([
          fetchCourses(ownerScope),
          fetchAssessments(ownerScope),
          fetchQuestionBanks()
        ]);
        setCourses(courseList);
        if (courseList.length > 0) {
          setCourseId((current) => current || courseList[0].id);
        }
        setAssessments(assessmentList);
        if (assessmentList.length > 0) {
          setSelectedAssessmentId((current) => current || assessmentList[0].id);
        }
        setBanks(bankList.map((bank) => bank.name));
      } catch (error) {
        console.error(error);
      } finally {
        setStatusMessage('');
      }
    }
    load();
  }, [userId, allowAllCourses]);

  useEffect(() => {
    if (!selectedAssessmentId) {
      setQuestions([]);
      return;
    }

    fetchQuestions(selectedAssessmentId)
      .then(setQuestions)
      .catch((error) => {
        console.error(error);
        setQuestions([]);
      });
  }, [selectedAssessmentId]);

  const sortedQuestions = useMemo(() => {
    return [...questions].sort((a, b) => a.position - b.position);
  }, [questions]);

  const handleAddQuestion = async () => {
    if (!questionForm.prompt.trim()) {
      return;
    }

    setSaving(true);
    try {
      const bankName = questionForm.bank || assessmentForm.bank;
      const questionPayload = {
        assessment_id: selectedAssessmentId || undefined,
        prompt: questionForm.prompt,
        question_type: questionForm.question_type,
        choices: questionForm.question_type === 'multiple_choice' ? questionForm.choices.filter(Boolean) : undefined,
        correct_answer: questionForm.question_type === 'boolean' ? questionForm.correct_answer === 'true' : questionForm.correct_answer,
        points: questionForm.points,
        position: questionForm.position,
        bank: bankName,
        metadata: { bank: bankName }
      };

      await createQuestion(questionPayload);
      setQuestionForm((current) => ({ ...current, prompt: '', choices: ['', ''], correct_answer: '', position: current.position + 1 }));
      if (selectedAssessmentId) {
        setQuestions(await fetchQuestions(selectedAssessmentId));
      }
      if (bankName && !banks.includes(bankName)) {
        setBanks((prev) => [...prev, bankName]);
      }
      setStatusMessage('Question added successfully.');
    } catch (error) {
      console.error(error);
      setStatusMessage('Unable to add question.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveQuestionEdit = async () => {
    if (!editingQuestion || !editingQuestion.prompt.trim()) return;
    setSaving(true);
    try {
      const normalizedCorrect =
        editingQuestion.question_type === 'boolean'
          ? String(editingQuestion.correct_answer).trim().toLowerCase() === 'true'
          : (editingQuestion.correct_answer as unknown as string | string[] | boolean | undefined);

      const updated = await updateQuestion(editingQuestion.id, {
        prompt: editingQuestion.prompt,
        points: editingQuestion.points,
        position: editingQuestion.position,
        correct_answer: normalizedCorrect
      });
      setQuestions((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
      setEditingQuestion(null);
      setStatusMessage('Question updated.');
    } catch (error) {
      setStatusMessage((error as Error)?.message ?? 'Unable to update question.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = (question: Question) => {
    setPendingDelete({
      label: `question "${question.prompt}"`,
      onConfirm: async () => {
        setSaving(true);
        try {
          await deleteQuestion(question.id);
          setQuestions((prev) => prev.filter((q) => q.id !== question.id));
          setStatusMessage('Question deleted.');
        } catch (error) {
          setStatusMessage((error as Error)?.message ?? 'Unable to delete question.');
        } finally {
          setSaving(false);
        }
      }
    });
  };

  const handleCreateAssessment = async () => {
    if (!courseId || !assessmentForm.title.trim() || !assessmentForm.due_date) {
      setStatusMessage('Select a course, title, and due date first.');
      return;
    }

    setSaving(true);
    setStatusMessage('Saving assessment…');
    try {
      const parsedLimit = Number(assessmentForm.time_limit_minutes);
      const timeLimit =
        assessmentForm.time_limit_minutes.trim() && Number.isFinite(parsedLimit) && parsedLimit > 0
          ? Math.min(300, Math.round(parsedLimit))
          : undefined;
      const created = await createAssessment({
        title: assessmentForm.title,
        course_id: courseId,
        assessment_type: assessmentForm.assessment_type,
        due_date: assessmentForm.due_date,
        max_attempts: assessmentForm.max_attempts,
        passing_score: assessmentForm.passing_score,
        published: assessmentForm.published,
        created_by: userId,
        metadata: {
          bank: assessmentForm.bank,
          ...(timeLimit ? { time_limit_minutes: timeLimit } : {})
        }
      });
      setAssessments((current) => [created, ...current]);
      setSelectedAssessmentId(created.id);
      setAssessmentForm((current) => ({ ...current, title: '', bank: '', time_limit_minutes: '' }));
      setStatusMessage('Assessment created. Add questions below.');
    } catch (error) {
      console.error(error);
      setStatusMessage('Unable to create assessment.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAssessmentPublish = async (assessment: Assessment) => {
    const nextPublished = !(assessment.published || assessment.status === 'published');
    setSaving(true);
    try {
      const updated = await updateAssessment(assessment.id, {
        published: nextPublished,
        status: nextPublished ? 'published' : 'draft'
      });
      setAssessments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setStatusMessage(`Assessment "${updated.title}" is now ${nextPublished ? 'published' : 'draft'}.`);
    } catch (error) {
      setStatusMessage((error as Error)?.message ?? 'Unable to update assessment status.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAssessmentEdit = async () => {
    if (!editingAssessment || !editingAssessment.title.trim()) return;
    setSaving(true);
    try {
      const editedLimit = resolveQuizTimeLimitMinutes(editingAssessment);
      const isPublished =
        Boolean(editingAssessment.published) || editingAssessment.status === 'published';
      const updated = await updateAssessment(editingAssessment.id, {
        title: editingAssessment.title,
        assessment_type: editingAssessment.assessment_type,
        due_date: editingAssessment.due_date ?? defaultDueDate(),
        max_attempts: editingAssessment.max_attempts,
        passing_score: editingAssessment.passing_score,
        published: isPublished,
        status: isPublished ? 'published' : 'draft',
        metadata: {
          ...(editingAssessment.metadata ?? {}),
          time_limit_minutes: editedLimit ?? null
        }
      });
      setAssessments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setEditingAssessment(null);
      setStatusMessage(`Assessment "${updated.title}" updated.`);
    } catch (error) {
      setStatusMessage((error as Error)?.message ?? 'Unable to update assessment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicateAssessment = async (assessment: Assessment) => {
    setSaving(true);
    try {
      const { assessment: cloned, copiedQuestions } = await duplicateAssessment(assessment.id);
      setAssessments((prev) => [cloned, ...prev]);
      setSelectedAssessmentId(cloned.id);
      setStatusMessage(
        `Duplicated "${assessment.title}" as "${cloned.title}" (${copiedQuestions} questions).`
      );
    } catch (error) {
      setStatusMessage((error as Error)?.message ?? 'Unable to duplicate assessment.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAssessment = (assessment: Assessment) => {
    setPendingDelete({
      label: `assessment "${assessment.title}"`,
      onConfirm: async () => {
        setSaving(true);
        try {
          await deleteAssessment(assessment.id);
          setAssessments((prev) => {
            const next = prev.filter((a) => a.id !== assessment.id);
            if (selectedAssessmentId === assessment.id) {
              setSelectedAssessmentId(next[0]?.id ?? '');
            }
            return next;
          });
          setStatusMessage(`Assessment "${assessment.title}" deleted.`);
        } catch (error) {
          setStatusMessage((error as Error)?.message ?? 'Unable to delete assessment.');
        } finally {
          setSaving(false);
        }
      }
    });
  };

  return (
    <section className="space-y-10" id="assessment-builder">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Assessment builder</CardTitle>
            <CardDescription>Build new assessments and organize question banks.</CardDescription>
          </CardHeader>
          <div className="space-y-6 px-6 pb-6">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="d-block space-y-2 text-sm text-muted">
                Course *
                <Select value={courseId} onChange={(event) => setCourseId(event.target.value)}>
                  {courses.length === 0 ? (
                    <option value="">No courses available</option>
                  ) : (
                    courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title}
                      </option>
                    ))
                  )}
                </Select>
              </label>
              <label className="space-y-2 text-sm text-muted">
                Assessment title *
                <Input
                  value={assessmentForm.title}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Enter assessment title"
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="d-block space-y-2 text-sm text-muted">
                Type
                <Select
                  value={assessmentForm.assessment_type}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, assessment_type: event.target.value as typeof current.assessment_type }))}
                >
                  <option value="quiz">Quiz</option>
                  <option value="assignment">Assignment</option>
                  <option value="survey">Survey</option>
                </Select>
              </label>
              <label className="space-y-2 text-sm text-muted">
                Due date *
                <Input
                  type="date"
                  required
                  value={assessmentForm.due_date}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, due_date: event.target.value }))}
                />
              </label>
              <label className="space-y-2 text-sm text-muted">
                Max attempts
                <Input
                  type="number"
                  min={1}
                  value={assessmentForm.max_attempts}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, max_attempts: Number(event.target.value) }))}
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="space-y-2 text-sm text-muted">
                Passing score (%)
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={assessmentForm.passing_score}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, passing_score: Number(event.target.value) }))}
                />
              </label>
              <label className="space-y-2 text-sm text-muted">
                Time limit (min, optional)
                <Input
                  type="number"
                  min={1}
                  max={300}
                  placeholder="Untimed"
                  value={assessmentForm.time_limit_minutes}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, time_limit_minutes: event.target.value }))}
                />
              </label>
              <label className="space-y-2 text-sm text-muted">
                Question bank
                <Input
                  value={assessmentForm.bank}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, bank: event.target.value }))}
                  placeholder="Bank name"
                />
              </label>
            </div>

            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
              <label className="d-flex align-items-center gap-2 text-sm text-muted">
                <input
                  type="checkbox"
                  checked={assessmentForm.published}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, published: event.target.checked }))}
                />
                Publish immediately to students
              </label>
              <Button onClick={handleCreateAssessment} disabled={saving || !courseId || !assessmentForm.title.trim() || !assessmentForm.due_date}>
                {saving ? 'Saving …' : 'Create assessment'}
              </Button>
            </div>

            {statusMessage ? <p className="text-sm text-muted mb-0">{statusMessage}</p> : null}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Published & draft assessments</CardTitle>
            <CardDescription>Select, publish, edit, or delete assessments.</CardDescription>
          </CardHeader>
          <div className="space-y-3 px-6 pb-6">
            {assessments.length === 0 ? (
              <p className="text-sm text-muted">No assessments created yet.</p>
            ) : (
              assessments.map((assessment) => {
                const isPublished = Boolean(assessment.published) || assessment.status === 'published';
                return (
                  <div
                    key={assessment.id}
                    className={`rounded-3xl border p-3 ${selectedAssessmentId === assessment.id ? 'border-primary bg-body-tertiary' : ''}`}
                  >
                    <div className="d-flex align-items-start justify-content-between gap-2">
                      <button
                        type="button"
                        className="btn btn-link p-0 text-start fw-semibold text-decoration-none"
                        onClick={() => setSelectedAssessmentId(assessment.id)}
                      >
                        {assessment.title}
                      </button>
                      <Badge variant={isPublished ? 'success' : 'secondary'}>
                        {isPublished ? 'published' : 'draft'}
                      </Badge>
                    </div>
                    <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleToggleAssessmentPublish(assessment)}
                        disabled={saving}
                      >
                        {isPublished ? 'Unpublish' : 'Publish'}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Duplicate ${assessment.title}`}
                        onClick={() => handleDuplicateAssessment(assessment)}
                        disabled={saving}
                      >
                        <Copy size={13} /> Clone
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingAssessment(assessment)}
                      >
                        <Pencil size={13} /> Edit
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteAssessment(assessment)}
                        disabled={saving}
                      >
                        <Trash2 size={13} /> Delete
                      </Button>
                    </div>
                  </div>
                );
              })
            )}

            {banks.length > 0 ? (
              <div className="pt-2">
                <p className="small fw-semibold text-muted mb-2">Question banks</p>
                <div className="d-flex flex-wrap gap-2">
                  {banks.map((bank) => (
                    <Badge key={bank} variant="secondary">
                      {bank}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Question composer</CardTitle>
          <CardDescription>Create objective and open response questions for any assessment.</CardDescription>
        </CardHeader>
        <div className="space-y-6 px-6 pb-6">
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-muted">
              Associate with assessment
              <Select value={selectedAssessmentId} onChange={(event) => setSelectedAssessmentId(event.target.value)}>
                <option value="">Select assessment</option>
                {assessments.map((assessment) => (
                  <option key={assessment.id} value={assessment.id}>
                    {assessment.title}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-2 text-sm text-muted">
              Question type
              <Select
                value={questionForm.question_type}
                onChange={(event) => setQuestionForm((current) => ({ ...current, question_type: event.target.value as typeof current.question_type }))}
              >
                {questionTypes.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-muted">
              Prompt
              <Textarea
                value={questionForm.prompt}
                onChange={(event) => setQuestionForm((current) => ({ ...current, prompt: event.target.value }))}
                placeholder="Write the question prompt"
              />
            </label>
            <div className="grid gap-4">
              <label className="space-y-2 text-sm text-muted">
                Points
                <Input
                  type="number"
                  min={1}
                  value={questionForm.points}
                  onChange={(event) => setQuestionForm((current) => ({ ...current, points: Number(event.target.value) }))}
                />
              </label>
              <label className="space-y-2 text-sm text-muted">
                Question bank
                <Input
                  value={questionForm.bank}
                  onChange={(event) => setQuestionForm((current) => ({ ...current, bank: event.target.value }))}
                  placeholder="Optional bank name"
                />
              </label>
            </div>
          </div>

          {questionForm.question_type === 'multiple_choice' ? (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-2">
                {questionForm.choices.map((choice, index) => (
                  <Input
                    key={index}
                    value={choice}
                    onChange={(event) =>
                      setQuestionForm((current) => {
                        const choices = [...current.choices];
                        choices[index] = event.target.value;
                        return { ...current, choices };
                      })
                    }
                    placeholder={`Choice ${index + 1}`}
                  />
                ))}
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setQuestionForm((current) => ({ ...current, choices: [...current.choices, ''] }))}
              >
                Add choice
              </Button>
            </div>
          ) : null}

          <label className="space-y-2 text-sm text-muted">
            Correct answer
            <Input
              value={questionForm.correct_answer}
              onChange={(event) => setQuestionForm((current) => ({ ...current, correct_answer: event.target.value }))}
              placeholder={questionForm.question_type === 'boolean' ? 'true or false' : 'Correct answer'}
            />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-muted">
              Position
              <Input
                type="number"
                min={1}
                value={questionForm.position}
                onChange={(event) => setQuestionForm((current) => ({ ...current, position: Number(event.target.value) }))}
              />
            </label>
            <div className="flex items-end justify-end">
              <Button onClick={handleAddQuestion} disabled={saving || !questionForm.prompt.trim()}>
                {saving ? 'Adding …' : 'Add question'}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Question preview</CardTitle>
          <CardDescription>Review, edit, or delete questions for the selected assessment.</CardDescription>
        </CardHeader>
        <div className="space-y-4 px-6 pb-6">
          {selectedAssessmentId && sortedQuestions.length === 0 ? (
            <p className="text-sm text-muted">No questions have been added to this assessment yet.</p>
          ) : null}
          {sortedQuestions.map((question) => (
            <div key={question.id} className="rounded-3xl border  bg-body-tertiary p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-strong">{question.prompt}</p>
                  <p className="text-sm text-muted">Type: {question.question_type.replace('_', ' ')}</p>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <Badge variant="secondary">{question.points} pts</Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Edit question ${question.prompt}`}
                    onClick={() => setEditingQuestion(question)}
                  >
                    <Pencil size={13} />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete question ${question.prompt}`}
                    onClick={() => handleDeleteQuestion(question)}
                    disabled={saving}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Dialog
        open={Boolean(editingAssessment)}
        onOpenChange={(open) => {
          if (!open) setEditingAssessment(null);
        }}
        title="Edit assessment"
      >
        {editingAssessment ? (
          <div className="d-grid gap-3">
            <label className="small text-muted">
              Assessment title
              <Input
                value={editingAssessment.title}
                onChange={(e) => setEditingAssessment({ ...editingAssessment, title: e.target.value })}
              />
            </label>
            <div className="row g-3">
              <div className="col-4">
                <label className="small text-muted d-block">
                  Due date
                  <Input
                    type="date"
                    value={editingAssessment.due_date ? editingAssessment.due_date.slice(0, 10) : defaultDueDate()}
                    onChange={(e) => setEditingAssessment({ ...editingAssessment, due_date: e.target.value })}
                  />
                </label>
              </div>
              <div className="col-4">
                <label className="small text-muted d-block">
                  Passing (%)
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={editingAssessment.passing_score}
                    onChange={(e) =>
                      setEditingAssessment({ ...editingAssessment, passing_score: Number(e.target.value) })
                    }
                  />
                </label>
              </div>
              <div className="col-4">
                <label className="small text-muted d-block">
                  Time limit (min)
                  <Input
                    type="number"
                    min={1}
                    max={300}
                    placeholder="Untimed"
                    value={resolveQuizTimeLimitMinutes(editingAssessment) ?? ''}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      const nextMinutes = val ? Math.max(1, Math.min(300, Number(val))) : null;
                      setEditingAssessment({
                        ...editingAssessment,
                        metadata: {
                          ...(editingAssessment.metadata ?? {}),
                          time_limit_minutes: nextMinutes
                        }
                      });
                    }}
                  />
                </label>
              </div>
            </div>
            <label className="d-flex align-items-center gap-2 small text-muted">
              <input
                type="checkbox"
                checked={Boolean(editingAssessment.published) || editingAssessment.status === 'published'}
                onChange={(e) =>
                  setEditingAssessment({
                    ...editingAssessment,
                    published: e.target.checked,
                    status: e.target.checked ? 'published' : 'draft'
                  })
                }
              />
              Published to students
            </label>
            <div className="d-flex justify-content-end gap-2 mt-2">
              <Button variant="ghost" onClick={() => setEditingAssessment(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveAssessmentEdit} disabled={saving || !editingAssessment.title.trim()}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog
        open={Boolean(editingQuestion)}
        onOpenChange={(open) => {
          if (!open) setEditingQuestion(null);
        }}
        title="Edit question"
      >
        {editingQuestion ? (
          <div className="d-grid gap-3">
            <label className="small text-muted">
              Prompt
              <Textarea
                value={editingQuestion.prompt}
                onChange={(e) => setEditingQuestion({ ...editingQuestion, prompt: e.target.value })}
              />
            </label>
            <div className="row g-3">
              <div className="col-6">
                <label className="small text-muted d-block">
                  Points
                  <Input
                    type="number"
                    min={1}
                    value={editingQuestion.points}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, points: Number(e.target.value) })}
                  />
                </label>
              </div>
              <div className="col-6">
                <label className="small text-muted d-block">
                  Position
                  <Input
                    type="number"
                    min={1}
                    value={editingQuestion.position}
                    onChange={(e) => setEditingQuestion({ ...editingQuestion, position: Number(e.target.value) })}
                  />
                </label>
              </div>
            </div>
            <label className="small text-muted">
              Correct answer
              <Input
                value={String(editingQuestion.correct_answer ?? '')}
                onChange={(e) =>
                  setEditingQuestion({
                    ...editingQuestion,
                    correct_answer: e.target.value as unknown as Question['correct_answer']
                  })
                }
              />
            </label>
            <div className="d-flex justify-content-end gap-2 mt-2">
              <Button variant="ghost" onClick={() => setEditingQuestion(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveQuestionEdit} disabled={saving || !editingQuestion.prompt.trim()}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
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
