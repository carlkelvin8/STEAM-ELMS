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

export function calculateLearnerXp(input: XpInput): number {
  const progressXp = Math.round(Math.max(0, input.totalProgress) * 2);
  const completionBonus = Math.max(0, input.completedCourses) * 150;
  const attemptXp = Math.max(0, input.attemptsCount) * 50;
  const scoreBonus = Math.round(Math.max(0, input.averageScore));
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
