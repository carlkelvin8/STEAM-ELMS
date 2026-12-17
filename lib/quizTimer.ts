export const LOW_TIME_WARNING_SECONDS = 60;

type AssessmentTimingLike = {
  time_limit_minutes?: number | null;
  duration_minutes?: number | null;
  metadata?: Record<string, unknown> | null;
};

/**
 * Resolves the optional quiz time limit (in minutes) from direct fields or metadata.
 * Returns null when the assessment is untimed.
 */
export function resolveQuizTimeLimitMinutes(assessment?: AssessmentTimingLike | null): number | null {
  if (!assessment) return null;
  const raw =
    assessment.time_limit_minutes ??
    assessment.metadata?.time_limit_minutes ??
    assessment.duration_minutes;

  if (raw === null || raw === undefined || typeof raw === 'boolean') return null;
  const parsed = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.min(300, Math.max(1, Math.round(parsed)));
}

/**
 * Formats remaining seconds into MM:SS (or H:MM:SS when >= 60 minutes).
 */
export function formatCountdown(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Returns true when 1 minute or less remains on a timed quiz.
 */
export function isLowTimeWarning(remainingSeconds: number | null): boolean {
  return remainingSeconds !== null && remainingSeconds > 0 && remainingSeconds <= LOW_TIME_WARNING_SECONDS;
}
