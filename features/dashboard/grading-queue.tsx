'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { fetchAssessments, fetchAttempts, gradeAttempt } from '@/services/assessmentService';
import type { Assessment, Attempt } from '@/database/schema';
import { downloadCsv } from '@/utils/csvExport';

export function GradingQueue({ userId }: { userId: string }) {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [scores, setScores] = useState<Record<string, string>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [assessmentList, attemptList] = await Promise.all([
        fetchAssessments(userId),
        fetchAttempts()
      ]);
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
      setAttempts([]);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const assessmentMap = new Map(assessments.map((a) => [a.id, a]));

  const handleSaveGrade = async (attempt: Attempt) => {
    const rawScore = Number(scores[attempt.id] ?? 0);
    if (Number.isNaN(rawScore)) return;

    setSavingId(attempt.id);
    setMessage(null);
    try {
      await gradeAttempt({
        attempt_id: attempt.id,
        score: rawScore,
        feedback: feedbacks[attempt.id] || undefined,
        status: 'graded'
      });
      setMessage('Submission graded and saved.');
      await load();
    } catch (err) {
      setMessage((err as Error)?.message ?? 'Unable to grade submission.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <Card className="mt-4">
      <CardHeader className="d-flex flex-row flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <CardTitle>Submission grading queue</CardTitle>
          <CardDescription>Review learner attempts, adjust scores, and leave feedback.</CardDescription>
        </div>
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
                  assessmentTitle: assessment?.title ?? 'Assessment',
                  assessmentType: assessment?.assessment_type ?? 'quiz',
                  learnerId: attempt.enrollment_id,
                  score: attempt.score ?? '',
                  status: attempt.status,
                  feedback: typeof fb === 'string' ? fb : '',
                  submittedAt: attempt.submitted_at ?? ''
                };
              }),
              [
                { header: 'Assessment', accessor: (r) => r.assessmentTitle },
                { header: 'Type', accessor: (r) => r.assessmentType },
                { header: 'Enrollment ID', accessor: (r) => r.learnerId },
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
      </CardHeader>
      <div className="card-body pt-0">
        {message ? <p className="small text-muted mb-3">{message}</p> : null}
        {attempts.length === 0 ? (
          <p className="small text-muted mb-0">No student submissions yet.</p>
        ) : (
          <div className="d-grid gap-3">
            {attempts.map((attempt) => {
              const assessment = assessmentMap.get(attempt.assessment_id);
              return (
                <div key={attempt.id} className="rounded-3 border p-3">
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                    <div>
                      <p className="fw-semibold mb-0">{assessment?.title ?? 'Assessment'}</p>
                      <p className="small text-muted mb-0">
                        Submitted: {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString() : 'In progress'}
                      </p>
                    </div>
                    <Badge variant={attempt.status === 'graded' ? 'success' : 'warning'}>
                      {attempt.status}
                    </Badge>
                  </div>
                  <div className="row g-2 align-items-end">
                    <div className="col-md-3">
                      <label className="small text-muted d-block">
                        Score
                        <Input
                          type="number"
                          min={0}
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
                        onClick={() => handleSaveGrade(attempt)}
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
  );
}
