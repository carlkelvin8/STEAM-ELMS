import type { LeaderboardEntry } from '@/lib/gamification';

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const response = await fetch('/api/lms/leaderboard');
  if (!response.ok) {
    throw new Error('Unable to load leaderboard');
  }
  return response.json();
}
