'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Clock, FileUp, Paperclip } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatCountdown, isLowTimeWarning, resolveQuizTimeLimitMinutes } from '@/lib/quizTimer';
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
  const [uploadingQuestionId, setUploadingQuestionId] = useState<string | null>(null);
  const [attachedFiles, setAttachedFiles] = useState<Record<string, { fileName: string; url: string }>>({});
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [autoSubmitted, setAutoSubmitted] = useState(false);
  const autoSubmitTriggeredRef = useRef(false);

  useEffect(() => {
    let active = true;
    setAssessment(null);
    setQuestions([]);
    setAnswers({});
    setAttachedFiles({});
    setLoadError('');
    setSubmitError('');
    setResult(null);
    setRemainingSeconds(null);
    setAutoSubmitted(false);
    autoSubmitTriggeredRef.current = false;

    async function load() {
      try {
        const [assessmentData, questionData] = await Promise.all([
          fetchAssessmentDetails(assessmentId),
          fetchQuestions(assessmentId)
        ]);
        if (!active) return;
        if (!assessmentData) {
          setLoadError('Assessment not found or no longer available.');
          return;
        }
        setAssessment(assessmentData);
        setQuestions(questionData);
        const limitMinutes = resolveQuizTimeLimitMinutes(assessmentData);
        setRemainingSeconds(limitMinutes ? limitMinutes * 60 : null);
      } catch (err) {
        if (!active) return;
        console.error(err);
        setLoadError('Unable to load assessment content.');
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [assessmentId]);

  const preparedQuestions = useMemo(() => {
    return [...questions].sort((a, b) => a.position - b.position);
  }, [questions]);

  const handleInput = (questionId: string, response: string | string[] | boolean) => {
    setAnswers((current) => ({ ...current, [questionId]: { question_id: questionId, response } }));
  };

  const handleFileUpload = async (questionId: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingQuestionId(questionId);
    setSubmitError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/lms/upload/student', { method: 'POST', body: formData });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.publicUrl) {
        throw new Error(data?.message || 'Unable to upload file.');
      }
      setAttachedFiles((prev) => ({
        ...prev,
        [questionId]: { fileName: data.fileName ?? file.name, url: data.publicUrl }
      }));
      const prevText =
        typeof answers[questionId]?.response === 'string' ? (answers[questionId].response as string) : '';
      const attachmentLine = `Attachment: ${data.publicUrl}`;
      const nextText = prevText ? `${prevText}\n${attachmentLine}` : attachmentLine;
      handleInput(questionId, nextText);
    } catch (err) {
      setSubmitError((err as Error)?.message ?? 'Unable to upload attachment.');
    } finally {
      setUploadingQuestionId(null);
      event.target.value = '';
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!assessment) {
      return;
    }

    setSaving(true);
    setSubmitError('');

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
      setSubmitError((err as Error)?.message || 'Unable to submit assessment at this time.');
    } finally {
      setSaving(false);
    }
  }, [answers, assessment, onSubmitted, userId]);

  const handleSubmitRef = useRef(handleSubmit);
  handleSubmitRef.current = handleSubmit;

  const timerActive = remainingSeconds !== null && remainingSeconds > 0 && !result && !saving;

  useEffect(() => {
    if (!timerActive) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [timerActive]);

  useEffect(() => {
    if (remainingSeconds === 0 && !result && !saving && assessment && !autoSubmitTriggeredRef.current) {
      autoSubmitTriggeredRef.current = true;
      setAutoSubmitted(true);
      void handleSubmitRef.current();
    }
  }, [assessment, remainingSeconds, result, saving]);

  const lowTimeWarning = isLowTimeWarning(remainingSeconds);
  const formattedTimer = useMemo(() => {
    if (remainingSeconds === null) return null;
    return formatCountdown(remainingSeconds);
  }, [remainingSeconds]);

  if (loadError) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Assessment</CardTitle>
          <CardDescription>{loadError}</CardDescription>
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
    <section className="space-y-6 rounded-3xl border  bg-body p-6 shadow-sm">
      <div className="d-flex flex-wrap align-items-start justify-content-between gap-2">
        <div className="space-y-2">
          <p className="text-sm uppercase tracking-[0.28em] text-muted">Assessment player</p>
          <h2 className="text-2xl font-semibold text-strong">{assessment.title}</h2>
          <p className="text-sm text-muted">Type: {assessment.assessment_type}</p>
        </div>
        {formattedTimer && !result ? (
          <Badge variant={lowTimeWarning ? 'danger' : 'secondary'}>
            <Clock size={13} className="me-1" /> {formattedTimer}
          </Badge>
        ) : !result ? (
          <Badge variant="secondary">Untimed</Badge>
        ) : null}
      </div>

      {submitError ? (
        <div className="alert alert-danger d-flex align-items-center gap-2 mb-0" role="alert">
          <AlertTriangle size={16} />
          <span>{submitError}</span>
        </div>
      ) : null}

      {lowTimeWarning && !result ? (
        <div className="alert alert-warning d-flex align-items-center gap-2 mb-0" role="alert">
          <AlertTriangle size={16} />
          <span>Less than 1 minute remaining! Your assessment will auto-submit when the timer reaches 00:00.</span>
        </div>
      ) : null}

      {preparedQuestions.map((question, index) => {
        const response = answers[question.id]?.response;

        return (
          <div key={question.id} className="space-y-3 rounded-3xl border  bg-body-tertiary p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted">Question {index + 1}</p>
                <p className="mt-2 text-lg font-semibold text-strong">{question.prompt}</p>
              </div>
              <Badge variant="secondary">{question.question_type.replace('_', ' ')}</Badge>
            </div>

            {question.question_type === 'multiple_choice' && Array.isArray(question.choices) ? (
              <div className="grid gap-3">
                {question.choices.map((choice) => (
                  <label key={choice} className="flex items-center gap-3 rounded-2xl border  bg-body px-4 py-3">
                    <input
                      type="radio"
                      name={question.id}
                      value={choice}
                      checked={response === choice}
                      onChange={() => handleInput(question.id, choice)}
                    />
                    <span className="text-sm text-strong">{choice}</span>
                  </label>
                ))}
              </div>
            ) : question.question_type === 'multiple_select' && Array.isArray(question.choices) ? (
              <div className="grid gap-3">
                {question.choices.map((choice) => {
                  const selectedList = Array.isArray(response) ? response : [];
                  const isChecked = selectedList.includes(choice);
                  return (
                    <label key={choice} className="flex items-center gap-3 rounded-2xl border  bg-body px-4 py-3">
                      <input
                        type="checkbox"
                        value={choice}
                        checked={isChecked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? Array.from(new Set([...selectedList, choice]))
                            : selectedList.filter((item) => item !== choice);
                          handleInput(question.id, next);
                        }}
                      />
                      <span className="text-sm text-strong">{choice}</span>
                    </label>
                  );
                })}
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
              <div className="d-grid gap-2">
                <Input
                  value={typeof response === 'string' ? response : ''}
                  onChange={(event) => handleInput(question.id, event.target.value)}
                  placeholder="Type your answer"
                  aria-label={`Answer for question ${index + 1}`}
                />
                {assessment.assessment_type === 'assignment' ? (
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <label className="btn btn-outline-secondary btn-sm mb-0">
                      <FileUp size={14} className="me-1" />
                      {uploadingQuestionId === question.id ? 'Uploading…' : 'Attach file / PDF'}
                      <input
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.doc,.docx,.ppt,.pptx,.zip"
                        className="visually-hidden"
                        disabled={uploadingQuestionId === question.id}
                        onChange={(e) => handleFileUpload(question.id, e)}
                      />
                    </label>
                    {attachedFiles[question.id] ? (
                      <a
                        href={attachedFiles[question.id].url}
                        target="_blank"
                        rel="noreferrer"
                        className="small text-decoration-none d-inline-flex align-items-center gap-1"
                      >
                        <Paperclip size={13} /> {attachedFiles[question.id].fileName}
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="d-grid gap-2">
                <Textarea
                  value={typeof response === 'string' ? response : ''}
                  onChange={(event) => handleInput(question.id, event.target.value)}
                  placeholder="Write your response"
                  aria-label={`Response for question ${index + 1}`}
                  rows={5}
                />
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <label className="btn btn-outline-secondary btn-sm mb-0">
                    <FileUp size={14} className="me-1" />
                    {uploadingQuestionId === question.id ? 'Uploading…' : 'Attach project file / PDF'}
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.doc,.docx,.ppt,.pptx,.zip"
                      className="visually-hidden"
                      disabled={uploadingQuestionId === question.id}
                      onChange={(e) => handleFileUpload(question.id, e)}
                    />
                  </label>
                  {attachedFiles[question.id] ? (
                    <a
                      href={attachedFiles[question.id].url}
                      target="_blank"
                      rel="noreferrer"
                      className="small text-decoration-none d-inline-flex align-items-center gap-1"
                    >
                      <Paperclip size={13} /> {attachedFiles[question.id].fileName}
                    </a>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        );
      })}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {result ? (
            <p className="text-sm text-muted">
              {autoSubmitted ? 'Time expired — auto-submitted. ' : ''}
              Result: {result.status} {result.score !== null ? `· Score ${result.score}%` : ''}
            </p>
          ) : (
            <p className="text-sm text-muted">Your attempt will be auto-scored for objective questions.</p>
          )}
        </div>
        <Button onClick={handleSubmit} disabled={saving || preparedQuestions.length === 0}>
          {saving ? 'Submitting …' : result ? 'Resubmit attempt' : 'Submit assessment'}
        </Button>
      </div>
    </section>
  );
}
