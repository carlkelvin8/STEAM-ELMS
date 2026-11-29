'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createAssessment,
  createQuestion,
  fetchAssessments,
  fetchQuestions,
  fetchQuestionBanks
} from '@/services/assessmentService';
import { fetchCourses } from '@/services/lmsService';
import type { Assessment, AssessmentType, Course, Question, QuestionType } from '@/database/schema';

const questionTypes = [
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'short_answer', label: 'Short answer' },
  { value: 'boolean', label: 'True / False' }
] as const;

export function AssessmentBuilder({ userId }: { userId: string }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [assessmentForm, setAssessmentForm] = useState<{
    title: string;
    assessment_type: AssessmentType;
    due_date: string;
    max_attempts: number;
    passing_score: number;
    published: boolean;
    bank: string;
  }>({
    title: '',
    assessment_type: 'quiz',
    due_date: '',
    max_attempts: 1,
    passing_score: 70,
    published: false,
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

  useEffect(() => {
    async function load() {
      setStatusMessage('Loading builder data…');
      try {
        const [courseList, assessmentList, bankList] = await Promise.all([
          fetchCourses(userId),
          fetchAssessments(userId),
          fetchQuestionBanks()
        ]);
        setCourses(courseList);
        if (courseList.length > 0) {
          setCourseId((current) => current || courseList[0].id);
        }
        setAssessments(assessmentList);
        setBanks(bankList.map((bank) => bank.name));
      } catch (error) {
        console.error(error);
      } finally {
        setStatusMessage('');
      }
    }
    load();
  }, [userId]);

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
      const questionPayload = {
        assessment_id: selectedAssessmentId || undefined,
        prompt: questionForm.prompt,
        question_type: questionForm.question_type,
        choices: questionForm.question_type === 'multiple_choice' ? questionForm.choices.filter(Boolean) : undefined,
        correct_answer: questionForm.question_type === 'boolean' ? questionForm.correct_answer === 'true' : questionForm.correct_answer,
        points: questionForm.points,
        position: questionForm.position,
        bank: questionForm.bank || assessmentForm.bank,
        metadata: { bank: questionForm.bank || assessmentForm.bank }
      };

      await createQuestion(questionPayload);
      setQuestionForm((current) => ({ ...current, prompt: '', choices: ['', ''], correct_answer: '', position: current.position + 1 }));
      if (selectedAssessmentId) {
        setQuestions(await fetchQuestions(selectedAssessmentId));
      }
      setStatusMessage('Question added successfully.');
    } catch (error) {
      console.error(error);
      setStatusMessage('Unable to add question.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAssessment = async () => {
    if (!courseId || !assessmentForm.title.trim() || !assessmentForm.due_date) {
      setStatusMessage('Select a course, title, and due date first.');
      return;
    }

    setSaving(true);
    setStatusMessage('Saving assessment…');
    try {
      const created = await createAssessment({
        title: assessmentForm.title,
        course_id: courseId,
        assessment_type: assessmentForm.assessment_type,
        due_date: assessmentForm.due_date,
        max_attempts: assessmentForm.max_attempts,
        passing_score: assessmentForm.passing_score,
        published: assessmentForm.published,
        created_by: userId,
        metadata: { bank: assessmentForm.bank }
      });
      setAssessments((current) => [created, ...current]);
      setSelectedAssessmentId(created.id);
      setAssessmentForm((current) => ({ ...current, title: '', bank: '' }));
      setStatusMessage('Assessment created. Add questions below.');
    } catch (error) {
      console.error(error);
      setStatusMessage('Unable to create assessment.');
    } finally {
      setSaving(false);
    }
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
            <div className="grid gap-4 md:grid-cols-3">
              <label className="space-y-2 text-sm text-slate-600">
                Course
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
              <label className="space-y-2 text-sm text-slate-600">
                Assessment title
                <Input
                  value={assessmentForm.title}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Enter assessment title"
                />
              </label>
              <label className="space-y-2 text-sm text-slate-600">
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
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <label className="space-y-2 text-sm text-slate-600">
                Due date
                <Input
                  type="date"
                  value={assessmentForm.due_date}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, due_date: event.target.value }))}
                />
              </label>
              <label className="space-y-2 text-sm text-slate-600">
                Max attempts
                <Input
                  type="number"
                  min={1}
                  value={assessmentForm.max_attempts}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, max_attempts: Number(event.target.value) }))}
                />
              </label>
              <label className="space-y-2 text-sm text-slate-600">
                Passing score
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={assessmentForm.passing_score}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, passing_score: Number(event.target.value) }))}
                />
              </label>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-2 text-sm text-slate-600">
                Question bank
                <Input
                  value={assessmentForm.bank}
                  onChange={(event) => setAssessmentForm((current) => ({ ...current, bank: event.target.value }))}
                  placeholder="Bank name"
                />
              </label>
              <div className="flex items-end justify-end">
                <Button onClick={handleCreateAssessment} disabled={saving || !assessmentForm.title.trim() || !assessmentForm.due_date}>
                  {saving ? 'Saving …' : 'Create assessment'}
                </Button>
              </div>
            </div>

            {statusMessage ? <p className="text-sm text-slate-500">{statusMessage}</p> : null}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Question banks</CardTitle>
            <CardDescription>Reuse questions across assessments and manage test items.</CardDescription>
          </CardHeader>
          <div className="space-y-4 px-6 pb-6">
            {banks.length === 0 ? (
              <p className="text-sm text-slate-500">No banks defined yet.</p>
            ) : (
              banks.map((bank) => (
                <div key={bank} className="rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4">
                  <p className="font-medium text-slate-900">{bank}</p>
                </div>
              ))
            )}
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
            <label className="space-y-2 text-sm text-slate-600">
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
            <label className="space-y-2 text-sm text-slate-600">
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
            <label className="space-y-2 text-sm text-slate-600">
              Prompt
              <Textarea
                value={questionForm.prompt}
                onChange={(event) => setQuestionForm((current) => ({ ...current, prompt: event.target.value }))}
                placeholder="Write the question prompt"
              />
            </label>
            <div className="grid gap-4">
              <label className="space-y-2 text-sm text-slate-600">
                Points
                <Input
                  type="number"
                  min={1}
                  value={questionForm.points}
                  onChange={(event) => setQuestionForm((current) => ({ ...current, points: Number(event.target.value) }))}
                />
              </label>
              <label className="space-y-2 text-sm text-slate-600">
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

          <label className="space-y-2 text-sm text-slate-600">
            Correct answer
            <Input
              value={questionForm.correct_answer}
              onChange={(event) => setQuestionForm((current) => ({ ...current, correct_answer: event.target.value }))}
              placeholder={questionForm.question_type === 'boolean' ? 'true or false' : 'Correct answer'}
            />
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-2 text-sm text-slate-600">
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
          <CardDescription>Review the current question set for the selected assessment.</CardDescription>
        </CardHeader>
        <div className="space-y-4 px-6 pb-6">
          {selectedAssessmentId && sortedQuestions.length === 0 ? (
            <p className="text-sm text-slate-500">No questions have been added to this assessment yet.</p>
          ) : null}
          {sortedQuestions.map((question) => (
            <div key={question.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-slate-900">{question.prompt}</p>
                  <p className="text-sm text-slate-500">Type: {question.question_type.replace('_', ' ')}</p>
                </div>
                <Badge variant="secondary">{question.points} pts</Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}
