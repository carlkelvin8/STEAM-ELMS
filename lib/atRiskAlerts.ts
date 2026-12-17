export type AtRiskInput = {
  id: string;
  userId: string;
  studentName: string;
  email: string;
  avatarUrl?: string | null;
  courseId: string;
  courseTitle: string;
  progress: number;
  status: string;
  avgScore: number | null;
  missedSessions: number;
};

export type AtRiskLearnerAlert = AtRiskInput & {
  riskLevel: 'high' | 'medium';
  reasons: string[];
};

export const LOW_QUIZ_THRESHOLD = 70;
export const STALLED_PROGRESS_THRESHOLD = 35;

/**
 * Flags enrolled learners showing low quiz averages, stalled course progress,
 * or missed attendance sessions, sorted from highest to lowest urgency.
 */
export function evaluateAtRiskLearners(inputs: AtRiskInput[]): AtRiskLearnerAlert[] {
  const alerts: AtRiskLearnerAlert[] = [];

  for (const item of inputs) {
    if (item.status === 'dropped') continue;
    const reasons: string[] = [];

    if (item.avgScore !== null && item.avgScore < LOW_QUIZ_THRESHOLD) {
      reasons.push(`Low quiz avg (${item.avgScore}%)`);
    }
    if (item.status !== 'completed' && item.status !== 'pending' && item.progress < STALLED_PROGRESS_THRESHOLD) {
      reasons.push(`Stalled progress (${item.progress}%)`);
    }
    if (item.missedSessions >= 1) {
      reasons.push(`${item.missedSessions} missed session${item.missedSessions === 1 ? '' : 's'}`);
    }

    if (reasons.length === 0) continue;

    const isHigh =
      reasons.length >= 2 ||
      (item.avgScore !== null && item.avgScore < 50) ||
      item.missedSessions >= 3;

    alerts.push({
      ...item,
      riskLevel: isHigh ? 'high' : 'medium',
      reasons
    });
  }

  return alerts.sort((a, b) => {
    if (a.riskLevel !== b.riskLevel) {
      return a.riskLevel === 'high' ? -1 : 1;
    }
    if (b.reasons.length !== a.reasons.length) {
      return b.reasons.length - a.reasons.length;
    }
    return a.progress - b.progress;
  });
}
