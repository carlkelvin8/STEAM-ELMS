'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { submitAttempt, fetchAssessmentDetails, fetchQuestions } from '@/services/assessmentService';
import type { Question, Assessment } from '@/database/schema';

type QuestionAnswer = {
  question_id: string;
  response: string | string[] | boolean;
};

export function AssessmentPlayer({
  assessmentId,
  userId,
  onSubmitted
}: {
  assessmentId: string;
  userId: string;
  onSubmitted?: () => void;
}) {
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>({});
  const [result, setResult] = useState<{ score: number | null; status: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setAssessment(null);
    setError('');
    setResult(null);
    async function load() {
      try {
        const [assessmentData, questionData] = await Promise.all([
          fetchAssessmentDetails(assessmentId),
          fetchQuestions(assessmentId)
        ]);
        if (!assessmentData) {
          setError('Assessment not found or no longer available.');
          return;
        }
        setAssessment(assessmentData);
        setQuestions(questionData);
      } catch (err) {
        console.error(err);
        setError('Unable to load assessment content.');
      }
    }

    load();
  }, [assessmentId]);

  const preparedQuestions = useMemo(() => {
    return [...questions].sort((a, b) => a.position - b.position);
  }, [questions]);

  const handleInput = (questionId: string, response: string | string[] | boolean) => {
    setAnswers((current) => ({ ...current, [questionId]: { question_id: questionId, response } }));
  };

  const handleSubmit = async () => {
    if (!assessment) {
      return;
    }

    setSaving(true);
    setError('');

    try {
      const payload = {
        assessment_id: assessment.id,
        user_id: userId,
        answers: Object.values(answers)
      };

      const attempt = await submitAttempt(payload);
      setResult({ score: attempt.score ?? null, status: attempt.status });
      onSubmitted?.();
    } catch (err) {
      console.error(err);
      setError('Unable to submit assessment at this time.');
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Assessment</CardTitle>
          <CardDescription>{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!assessment) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Loading assessment</CardTitle>
          <CardDescription>Please wait while we load the assessment content.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <section className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm uppercase tracking-[0.28em] text-slate-500">Assessment player</p>
        <h2 className="text-2xl font-semibold text-slate-900">{assessment.title}</h2>
        <p className="text-sm text-slate-600">Type: {assessment.assessment_type}</p>
      </div>

      {preparedQuestions.map((question, index) => {
        const response = answers[question.id]?.response;

        return (
          <div key={question.id} className="space-y-3 rounded-3xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-slate-600">Question {index + 1}</p>
                <p className="mt-2 text-lg font-semibold text-slate-900">{question.prompt}</p>
              </div>
              <Badge variant="secondary">{question.question_type.replace('_', ' ')}</Badge>
            </div>

            {question.question_type === 'multiple_choice' && Array.isArray(question.choices) ? (
              <div className="grid gap-3">
                {question.choices.map((choice) => (
                  <label key={choice} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                    <input
                      type="radio"
                      name={question.id}
                      value={choice}
                      checked={response === choice}
                      onChange={() => handleInput(question.id, choice)}
                    />
                    <span className="text-sm text-slate-700">{choice}</span>
                  </label>
                ))}
              </div>
            ) : question.question_type === 'boolean' ? (
              <div className="flex gap-3">
                {['True', 'False'].map((option) => (
                  <Button
                    key={option}
                    variant={response === (option === 'True') ? 'default' : 'secondary'}
                    size="sm"
                    onClick={() => handleInput(question.id, option === 'True')}
                  >
                    {option}
                  </Button>
                ))}
              </div>
            ) : question.question_type === 'short_answer' ? (
              <Input
                value={typeof response === 'string' ? response : ''}
                onChange={(event) => handleInput(question.id, event.target.value)}
                placeholder="Type your answer"
              />
            ) : (
              <Textarea
                value={typeof response === 'string' ? response : ''}
                onChange={(event) => handleInput(question.id, event.target.value)}
                placeholder="Write your response"
                rows={5}
              />
            )}
          </div>
        );
      })}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {result ? (
            <p className="text-sm text-slate-600">Result: {result.status} {result.score !== null ? `· Score ${result.score}%` : ''}</p>
          ) : (
            <p className="text-sm text-slate-600">Your attempt will be auto-scored for objective questions.</p>
          )}
        </div>
        <Button onClick={handleSubmit} disabled={saving || preparedQuestions.length === 0}>
          {saving ? 'Submitting …' : result ? 'Resubmit attempt' : 'Submit assessment'}
        </Button>
      </div>
    </section>
  );
}
