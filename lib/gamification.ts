export type XpInput = {
  totalProgress: number;
  completedCourses: number;
  attemptsCount: number;
  averageScore: number;
};

export type LeaderboardEntry = {
  userId: string;
  name: string;
  avatarUrl?: string | null;
  xp: number;
  completedCourses: number;
  rank: number;
};

function safeNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

export function calculateLearnerXp(input: XpInput): number {
  const progressXp = Math.round(safeNonNegative(input.totalProgress) * 2);
  const completionBonus = Math.round(safeNonNegative(input.completedCourses)) * 150;
  const attemptXp = Math.round(safeNonNegative(input.attemptsCount)) * 50;
  const scoreBonus = Math.round(safeNonNegative(input.averageScore));
  return progressXp + completionBonus + attemptXp + scoreBonus;
}

export function rankLeaderboard(
  entries: Array<Omit<LeaderboardEntry, 'rank'>>
): LeaderboardEntry[] {
  return [...entries]
    .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name))
    .map((entry, index) => ({
      ...entry,
      rank: index + 1
    }));
}
