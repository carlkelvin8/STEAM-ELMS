'use client';

import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { fetchAssessments, fetchAttempts } from '@/services/assessmentService';
import type { Assessment, Attempt } from '@/database/schema';

export function AttemptHistory({ userId, refreshKey = 0 }: { userId: string; refreshKey?: number }) {
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId || userId === 'current-user') {
      setLoading(false);
      return;
    }

    let active = true;
    Promise.all([fetchAttempts(userId), fetchAssessments()])
      .then(([attList, assessList]) => {
        if (!active) return;
        setAttempts(attList);
        setAssessments(assessList);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId, refreshKey]);

  const assessmentMap = new Map(assessments.map((a) => [a.id, a]));

  return (
    <Card className="mt-4">
      <CardHeader>
        <div className="d-flex align-items-center gap-2">
          <History size={18} className="text-primary" />
          <CardTitle className="mb-0">Attempt history & feedback</CardTitle>
        </div>
        <CardDescription>Review your submitted quizzes, scores, and instructor comments.</CardDescription>
      </CardHeader>
      <div className="card-body pt-0">
        {loading ? (
          <p className="small text-muted mb-0">Loading attempt history…</p>
        ) : attempts.length === 0 ? (
          <p className="small text-muted mb-0">No assessment attempts recorded yet.</p>
        ) : (
          <div className="d-grid gap-2">
            {attempts.map((attempt) => {
              const title = assessmentMap.get(attempt.assessment_id)?.title ?? 'Assessment';
              const meta = attempt.metadata as Record<string, unknown> | undefined;
              const rawFeedback = meta?.feedback ?? meta?.reviewed_feedback;
              const feedback = typeof rawFeedback === 'string' ? rawFeedback : null;
              return (
                <div key={attempt.id} className="rounded-3 border p-3">
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="fw-semibold text-strong">{title}</span>
                    <div className="d-flex align-items-center gap-2">
                      {attempt.score !== null && attempt.score !== undefined ? (
                        <Badge variant="success">Score: {attempt.score}</Badge>
                      ) : null}
                      <Badge variant={attempt.status === 'graded' ? 'success' : 'warning'}>
                        {attempt.status}
                      </Badge>
                    </div>
                  </div>
                  <p className="small text-muted mb-0 mt-1">
                    Submitted: {attempt.submitted_at ? new Date(attempt.submitted_at).toLocaleString() : 'In progress'}
                  </p>
                  {feedback ? (
                    <p className="small mb-0 mt-2 border-top pt-2">
                      <strong>Instructor feedback:</strong> {feedback}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
