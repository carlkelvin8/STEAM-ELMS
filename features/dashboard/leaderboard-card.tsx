'use client';

import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { UserAvatar } from '@/components/ui/user-avatar';
import type { LeaderboardEntry } from '@/lib/gamification';
import { fetchLeaderboard } from '@/services/leaderboardService';

export function LeaderboardCard({ currentUserId }: { currentUserId?: string }) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard()
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Card className="mt-4">
      <CardHeader>
        <div className="d-flex align-items-center gap-2">
          <Trophy size={18} className="text-warning" />
          <CardTitle className="mb-0">Learner leaderboard</CardTitle>
        </div>
        <CardDescription>Earn XP by completing courses and passing quizzes.</CardDescription>
      </CardHeader>
      <div className="card-body pt-0">
        {loading ? (
          <p className="small text-muted mb-0">Loading leaderboard…</p>
        ) : entries.length === 0 ? (
          <p className="small text-muted mb-0">No learner rankings yet.</p>
        ) : (
          <div className="d-grid gap-2">
            {entries.map((entry) => {
              const isMe = currentUserId === entry.userId;
              return (
                <div
                  key={entry.userId}
                  className={`rounded-3 border p-2 px-3 d-flex align-items-center justify-content-between ${
                    isMe ? 'border-primary' : ''
                  }`}
                >
                  <div className="d-flex align-items-center gap-2">
                    <Badge variant={entry.rank === 1 ? 'success' : 'secondary'}>#{entry.rank}</Badge>
                    <UserAvatar src={entry.avatarUrl} name={entry.name} size={26} fontSize="0.68rem" className="avatar--sm" />
                    <span className="fw-semibold small">
                      {entry.name} {isMe ? '(You)' : ''}
                    </span>
                  </div>
                  <span className="small fw-semibold tabular text-primary">{entry.xp} XP</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Card>
  );
}
