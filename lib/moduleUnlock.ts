export type CourseUnlockPolicy = {
  sequentialUnlock: boolean;
  requireQuizPass: boolean;
  minQuizScore: number;
};

export type ModuleUnlockStatus = {
  unlocked: boolean;
  lockReason: string | null;
};

type ModuleLike = {
  id: string;
  title: string;
  position: number;
  metadata?: Record<string, unknown> | null;
};

type LessonLike = {
  id: string;
  module_id: string;
  published?: boolean;
};

export const DEFAULT_MIN_QUIZ_SCORE = 70;

export function resolveCourseUnlockPolicy(
  metadata?: Record<string, unknown> | null
): CourseUnlockPolicy {
  const rawMin = Number(metadata?.min_quiz_score ?? DEFAULT_MIN_QUIZ_SCORE);
  const minQuizScore =
    Number.isFinite(rawMin) && rawMin >= 1 && rawMin <= 100
      ? Math.round(rawMin)
      : DEFAULT_MIN_QUIZ_SCORE;

  return {
    sequentialUnlock: Boolean(metadata?.sequential_unlock),
    requireQuizPass: Boolean(metadata?.require_quiz_pass),
    minQuizScore
  };
}

/**
 * Evaluates unlock status for each module in a course based on sequential lesson
 * completion and optional quiz passing score prerequisites.
 */
export function evaluateCourseModuleUnlocks(params: {
  modules: ModuleLike[];
  lessons: LessonLike[];
  completedLessonIds: Set<string>;
  policy: CourseUnlockPolicy;
  hasCourseQuizzes: boolean;
  bestQuizScore: number | null;
}): Record<string, ModuleUnlockStatus> {
  const { modules, lessons, completedLessonIds, policy, hasCourseQuizzes, bestQuizScore } = params;
  const sorted = [...modules].sort((a, b) => a.position - b.position);
  const result: Record<string, ModuleUnlockStatus> = {};

  for (let i = 0; i < sorted.length; i += 1) {
    const mod = sorted[i];
    if (i === 0) {
      result[mod.id] = { unlocked: true, lockReason: null };
      continue;
    }

    const reasons: string[] = [];

    const explicitPrereqId =
      typeof mod.metadata?.prerequisite_module_id === 'string'
        ? mod.metadata.prerequisite_module_id
        : null;
    const prevModule = explicitPrereqId
      ? sorted.find((m) => m.id === explicitPrereqId) ?? sorted[i - 1]
      : sorted[i - 1];

    if ((policy.sequentialUnlock || explicitPrereqId) && prevModule) {
      const prevStatus = result[prevModule.id];
      const prevLessons = lessons.filter(
        (l) => l.module_id === prevModule.id && l.published !== false
      );
      const allPrevDone =
        prevLessons.length === 0 || prevLessons.every((l) => completedLessonIds.has(l.id));
      if (prevStatus && !prevStatus.unlocked) {
        reasons.push(`Unlock and complete "${prevModule.title}"`);
      } else if (!allPrevDone) {
        reasons.push(`Complete "${prevModule.title}"`);
      }
    }

    if (policy.requireQuizPass && hasCourseQuizzes) {
      if (bestQuizScore === null || bestQuizScore < policy.minQuizScore) {
        reasons.push(`Pass a course quiz (>= ${policy.minQuizScore}%)`);
      }
    }

    if (reasons.length > 0) {
      result[mod.id] = {
        unlocked: false,
        lockReason: `${reasons.join(' and ')} to unlock.`
      };
    } else {
      result[mod.id] = { unlocked: true, lockReason: null };
    }
  }

  return result;
}
