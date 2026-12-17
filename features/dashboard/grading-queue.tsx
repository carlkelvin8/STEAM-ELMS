'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Paperclip,
  RotateCcw,
  X
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState, SkeletonRows } from '@/components/skeleton';
import { extractAttachmentsAndText } from '@/lib/submissionAttachments';
import {
  EnrichedAttempt,
  fetchAssessments,
  fetchAttempts,
  gradeAttempt
} from '@/services/assessmentService';
import type { Assessment } from '@/database/schema';
import { downloadCsv } from '@/utils/csvExport';

const RUBRIC_QUICK_CHIPS = [
  'Clear methodology',
  'Strong STEAM analysis',
  'Needs citations',
  'Revise calculations'
] as const;

export function GradingQueue({ userId }: { userId: string }) {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [attempts, setAttempts] = useState<EnrichedAttempt[]>([]);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'submitted' | 'graded' | 'returned'>('all');
  const [reviewAttempt, setReviewAttempt] = useState<EnrichedAttempt | null>(null);
  const loadSeqRef = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    setLoading(true);
    try {
      const [assessmentList, attemptList] = await Promise.all([
        fetchAssessments(userId),
        fetchAttempts(undefined, undefined, { includeAnswers: true })
      ]);
      if (seq !== loadSeqRef.current) return;
      const myAssessmentIds = new Set(assessmentList.map((a) => a.id));
      const relevantAttempts = attemptList.filter((att) => myAssessmentIds.has(att.assessment_id));
      setAssessments(assessmentList);
      setAttempts(relevantAttempts);

      const initialScores: Record<string, string> = {};
      const initialFeedbacks: Record<string, string> = {};
      for (const att of relevantAttempts) {
        initialScores[att.id] = att.score !== null && att.score !== undefined ? String(att.score) : '';
        const meta = att.metadata as Record<string, unknown> | undefined;
        const existingFb = meta?.feedback ?? meta?.reviewed_feedback;
        if (typeof existingFb === 'string') {
          initialFeedbacks[att.id] = existingFb;
        }
      }
      setScores(initialScores);
      setFeedbacks(initialFeedbacks);
    } catch {
      if (seq !== loadSeqRef.current) return;
      setAttempts([]);
    } finally {
      if (seq === loadSeqRef.current) {
        setLoading(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    load();
    return () => {
      loadSeqRef.current += 1;
    };
  }, [load]);

  useEffect(() => {
    if (!reviewAttempt) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setReviewAttempt(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reviewAttempt]);

  const assessmentMap = useMemo(
    () => new Map(assessments.map((a) => [a.id, a])),
    [assessments]
  );

  const filteredAttempts = useMemo(() => {
    if (statusFilter === 'all') return attempts;
    return attempts.filter((att) => att.status === statusFilter);
  }, [attempts, statusFilter]);

  const handleSaveGrade = async (
    attempt: EnrichedAttempt,
    targetStatus: 'graded' | 'returned' = 'graded'
  ) => {
    const rawStr = (scores[attempt.id] ?? '').trim();
    if (!rawStr) {
      setMessage('Enter a score between 0 and 100 before saving.');
      return;
    }
    const rawScore = Number(rawStr);
    if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > 100) {
      setMessage('Score must be a valid number between 0 and 100.');
      return;
    }

    setSavingId(attempt.id);
    setMessage(null);
    try {
      await gradeAttempt({
        attempt_id: attempt.id,
        score: rawScore,
        feedback: feedbacks[attempt.id] || undefined,
        status: targetStatus
      });
      setMessage(
        targetStatus === 'returned'
          ? 'Feedback and grade returned to student.'
          : 'Submission graded and saved.'
      );
      setReviewAttempt(null);
      await load();
    } catch (err) {
      setMessage((err as Error)?.message ?? 'Unable to grade submission.');
    } finally {
      setSavingId(null);
    }
  };

  const appendRubricChip = (attemptId: string, chip: string) => {
    setFeedbacks((prev) => {
      const current = prev[attemptId]?.trim() ?? '';
      if (current.includes(chip)) return prev;
      return {
        ...prev,
        [attemptId]: current ? `${current} ${chip}.` : `${chip}.`
      };
    });
  };

  return (
    <>
      <Card className="mt-4">
        <CardHeader className="d-flex flex-row flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <CardTitle>Submission grading queue</CardTitle>
            <CardDescription>
              Click any submission to preview attached files, apply rubric feedback, and return grades.
            </CardDescription>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            {(['all', 'submitted', 'graded', 'returned'] as const).map((status) => (
              <Button
                key={status}
                type="button"
                size="sm"
                variant={statusFilter === status ? 'default' : 'secondary'}
                onClick={() => setStatusFilter(status)}
              >
                {status === 'all'
                  ? 'All'
                  : status === 'submitted'
                    ? 'Needs review'
                    : status === 'graded'
                      ? 'Graded'
                      : 'Returned'}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={attempts.length === 0}
              onClick={() =>
                downloadCsv(
                  `gradebook-${new Date().toISOString().slice(0, 10)}.csv`,
                  attempts.map((attempt) => {
                    const assessment = assessmentMap.get(attempt.assessment_id);
                    const meta = attempt.metadata as Record<string, unknown> | undefined;
                    const fb = meta?.feedback ?? meta?.reviewed_feedback ?? '';
                    return {
                      learner: attempt.learner_name || attempt.enrollment_id,
                      email: attempt.learner_email || '',
                      assessmentTitle: assessment?.title ?? 'Assessment',
                      assessmentType: assessment?.assessment_type ?? 'quiz',
                      score: attempt.score ?? '',
                      status: attempt.status,
                      feedback: typeof fb === 'string' ? fb : '',
                      submittedAt: attempt.submitted_at ?? ''
                    };
                  }),
                  [
                    { header: 'Learner', accessor: (r) => r.learner },
                    { header: 'Email', accessor: (r) => r.email },
                    { header: 'Assessment', accessor: (r) => r.assessmentTitle },
                    { header: 'Type', accessor: (r) => r.assessmentType },
                    { header: 'Score', accessor: (r) => r.score },
                    { header: 'Status', accessor: (r) => r.status },
                    { header: 'Feedback', accessor: (r) => r.feedback },
                    { header: 'Submitted At', accessor: (r) => r.submittedAt }
                  ]
                )
              }
            >
              <Download size={14} className="me-1" /> Export Gradebook CSV
            </Button>
          </div>
        </CardHeader>
        <div className="card-body pt-0">
          {message ? <p className="small text-muted mb-3">{message}</p> : null}
          {loading ? (
            <SkeletonRows count={3} />
          ) : filteredAttempts.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={attempts.length === 0 ? 'No student submissions yet' : 'No submissions match this status'}
              description={
                attempts.length === 0
                  ? 'Learner quiz and assignment submissions will appear here.'
                  : 'Try switching the status filter above.'
              }
            />
          ) : (
            <div className="d-grid gap-3">
              {filteredAttempts.map((attempt) => {
                const assessment = assessmentMap.get(attempt.assessment_id);
                const attachmentCount = (attempt.answers ?? []).reduce(
                  (sum, ans) => sum + extractAttachmentsAndText(ans.response).attachments.length,
                  0
                );
                return (
                  <div key={attempt.id} className="rounded-3 border p-3">
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                      <div>
                        <p className="fw-semibold mb-0">
                          {assessment?.title ?? 'Assessment'}{' '}
                          {attempt.learner_name ? (
                            <span className="fw-normal text-muted">· {attempt.learner_name}</span>
                          ) : null}
                        </p>
                        <p className="small text-muted mb-0">
                          Submitted: {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString() : 'In progress'}
                          {attempt.learner_email ? ` · ${attempt.learner_email}` : ''}
                        </p>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        {attachmentCount > 0 ? (
                          <Badge variant="secondary">
                            <Paperclip size={11} className="me-1" />
                            {attachmentCount} file{attachmentCount === 1 ? '' : 's'}
                          </Badge>
                        ) : null}
                        <Badge
                          variant={
                            attempt.status === 'graded'
                              ? 'success'
                              : attempt.status === 'returned'
                                ? 'secondary'
                                : 'warning'
                          }
                        >
                          {attempt.status}
                        </Badge>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => setReviewAttempt(attempt)}
                        >
                          <Eye size={14} className="me-1" /> Review submission
                        </Button>
                      </div>
                    </div>
                    <div className="row g-2 align-items-end">
                      <div className="col-md-3">
                        <label className="small text-muted d-block">
                          Score
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            value={scores[attempt.id] ?? ''}
                            onChange={(e) => setScores((prev) => ({ ...prev, [attempt.id]: e.target.value }))}
                          />
                        </label>
                      </div>
                      <div className="col-md-6">
                        <label className="small text-muted d-block">
                          Feedback
                          <Input
                            value={feedbacks[attempt.id] ?? ''}
                            onChange={(e) => setFeedbacks((prev) => ({ ...prev, [attempt.id]: e.target.value }))}
                            placeholder="Optional feedback for student"
                          />
                        </label>
                      </div>
                      <div className="col-md-3 d-flex justify-content-end">
                        <Button
                          size="sm"
                          onClick={() => handleSaveGrade(attempt, 'graded')}
                          disabled={savingId === attempt.id}
                        >
                          {savingId === attempt.id ? 'Saving…' : 'Save grade'}
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {reviewAttempt ? (
        <div
          className="sf-drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Submission review drawer"
          onClick={(event) => {
            if (event.target === event.currentTarget) setReviewAttempt(null);
          }}
        >
          <div className="sf-drawer-panel">
            <div className="d-flex align-items-start justify-content-between gap-3 border-bottom p-4">
              <div>
                <p className="small text-uppercase text-muted mb-1">Submission review</p>
                <h3 className="h5 fw-bold text-strong mb-1">
                  {assessmentMap.get(reviewAttempt.assessment_id)?.title ?? 'Assessment'}
                </h3>
                <p className="small text-muted mb-0">
                  {reviewAttempt.learner_name || 'Learner'}
                  {reviewAttempt.learner_email ? ` (${reviewAttempt.learner_email})` : ''} ·{' '}
                  {reviewAttempt.submitted_at
                    ? new Date(reviewAttempt.submitted_at).toLocaleString()
                    : 'Submitted'}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label="Close review drawer"
                onClick={() => setReviewAttempt(null)}
              >
                <X size={16} />
              </Button>
            </div>

            <div className="flex-grow-1 overflow-auto p-4 d-grid gap-3">
              {(reviewAttempt.answers ?? []).length === 0 ? (
                <p className="small text-muted mb-0">
                  No individual question answers were recorded for this attempt.
                </p>
              ) : (
                (reviewAttempt.answers ?? []).map((ans, index) => {
                  const parsed = extractAttachmentsAndText(ans.response);
                  return (
                    <div key={ans.id} className="rounded-3 border p-3 d-grid gap-2">
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <span className="small fw-semibold text-strong">
                          Question {index + 1}: {ans.prompt ?? 'Response'}
                        </span>
                        {ans.points !== null ? (
                          <Badge variant="secondary">{ans.points} pts</Badge>
                        ) : null}
                      </div>

                      {parsed.text ? (
                        <div className="rounded-2 bg-body-secondary p-2 small" style={{ whiteSpace: 'pre-wrap' }}>
                          {parsed.text}
                        </div>
                      ) : null}

                      {parsed.attachments.length > 0 ? (
                        <div className="d-grid gap-2 pt-1">
                          {parsed.attachments.map((att) => (
                            <div key={att.url} className="rounded-2 border p-2 d-grid gap-2">
                              <div className="d-flex align-items-center justify-content-between gap-2">
                                <span className="small fw-semibold d-inline-flex align-items-center gap-1 text-truncate">
                                  <Paperclip size={13} /> {att.fileName}
                                </span>
                                <a
                                  href={att.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="btn btn-secondary btn-sm"
                                >
                                  <ExternalLink size={13} className="me-1" /> Open file
                                </a>
                              </div>
                              {att.kind === 'image' ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={att.url}
                                  alt={att.fileName}
                                  className="img-fluid rounded-2 border"
                                  style={{ maxHeight: 260, objectFit: 'contain' }}
                                />
                              ) : null}
                              {att.kind === 'pdf' ? (
                                <iframe
                                  src={att.url}
                                  title={`Preview ${att.fileName}`}
                                  className="w-100 rounded-2 border"
                                  style={{ height: 280 }}
                                />
                              ) : null}
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}

              <div className="rounded-3 border p-3 d-grid gap-3">
                <div className="row g-3">
                  <div className="col-sm-4">
                    <label className="small text-muted d-block">
                      Score (%)
                      <Input
                        type="number"
                        min={0}
                        max={100}
                        value={scores[reviewAttempt.id] ?? ''}
                        onChange={(e) =>
                          setScores((prev) => ({ ...prev, [reviewAttempt.id]: e.target.value }))
                        }
                      />
                    </label>
                  </div>
                  <div className="col-sm-8">
                    <p className="small text-muted mb-1">Quick rubric feedback</p>
                    <div className="d-flex flex-wrap gap-1">
                      {RUBRIC_QUICK_CHIPS.map((chip) => (
                        <Button
                          key={chip}
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => appendRubricChip(reviewAttempt.id, chip)}
                        >
                          + {chip}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>

                <label className="small text-muted d-block">
                  Written feedback for student
                  <Textarea
                    rows={4}
                    value={feedbacks[reviewAttempt.id] ?? ''}
                    onChange={(e) =>
                      setFeedbacks((prev) => ({ ...prev, [reviewAttempt.id]: e.target.value }))
                    }
                    placeholder="Write constructive feedback, rubric notes, or next steps..."
                  />
                </label>
              </div>
            </div>

            <div className="border-top p-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <Button type="button" variant="ghost" onClick={() => setReviewAttempt(null)}>
                Cancel
              </Button>
              <div className="d-flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={savingId === reviewAttempt.id}
                  onClick={() => handleSaveGrade(reviewAttempt, 'returned')}
                >
                  <RotateCcw size={14} className="me-1" />
                  {savingId === reviewAttempt.id ? 'Returning…' : 'Return to student'}
                </Button>
                <Button
                  type="button"
                  disabled={savingId === reviewAttempt.id}
                  onClick={() => handleSaveGrade(reviewAttempt, 'graded')}
                >
                  <CheckCircle2 size={14} className="me-1" />
                  {savingId === reviewAttempt.id ? 'Saving…' : 'Save grade'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
