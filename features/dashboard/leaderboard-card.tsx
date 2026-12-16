'use client';

import { useEffect, useState } from 'react';
import { Crown, Sparkles, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { UserAvatar } from '@/components/ui/user-avatar';
import type { LeaderboardEntry } from '@/lib/gamification';
import { fetchLeaderboard } from '@/services/leaderboardService';

function getXpLevel(xp: number) {
  const level = Math.floor(xp / 100) + 1;
  const progress = xp % 100;
  const title =
    level >= 8
      ? 'STEAM Innovator'
      : level >= 5
        ? 'Campus Architect'
        : level >= 3
          ? 'STEAM Explorer'
          : 'Rising Builder';
  return { level, progress, nextLevelXp: level * 100, title };
}

export function LeaderboardCard({
  currentUserId,
  className = 'mt-4'
}: {
  currentUserId?: string;
  className?: string;
}) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard()
      .then(setEntries)
      .catch(() => setEntries([]))
      .finally(() => setLoading(false));
  }, []);

  const myEntry = entries.find((e) => e.userId === currentUserId);

  return (
    <Card className={`border-0 shadow-sm ${className}`}>
      <CardHeader className="px-4 pt-4 pb-3">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div className="d-flex align-items-center gap-2">
            <span className="sq sq--sm sq--yellow">
              <Trophy size={15} />
            </span>
            <div>
              <CardTitle className="mb-0">Learner Leaderboard</CardTitle>
              <CardDescription className="mb-0">
                Earn XP by completing courses, VR labs, and quizzes.
              </CardDescription>
            </div>
          </div>
          {myEntry ? (
            <Badge variant="default">
              <Sparkles size={11} /> Rank #{myEntry.rank}
            </Badge>
          ) : null}
        </div>
      </CardHeader>

      <div className="card-body pt-0 px-4 pb-4 d-flex flex-column justify-content-between gap-3">
        {loading ? (
          <p className="small text-muted mb-0">Loading leaderboard…</p>
        ) : entries.length === 0 ? (
          <p className="small text-muted mb-0">No learner rankings yet.</p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {entries.map((entry) => {
              const isMe = currentUserId === entry.userId;
              const { level, progress, title } = getXpLevel(entry.xp);
              const medalStyle =
                entry.rank === 1
                  ? { bg: 'rgba(245, 158, 11, 0.16)', color: '#d97706', border: 'rgba(245, 158, 11, 0.35)' }
                  : entry.rank === 2
                    ? { bg: 'rgba(148, 163, 184, 0.18)', color: '#475569', border: 'rgba(148, 163, 184, 0.35)' }
                    : entry.rank === 3
                      ? { bg: 'rgba(180, 83, 9, 0.14)', color: '#b45309', border: 'rgba(180, 83, 9, 0.3)' }
                      : { bg: 'var(--surface-2)', color: 'var(--muted)', border: 'var(--border)' };

              return (
                <div
                  key={entry.userId}
                  className="rounded-3 p-3 d-flex flex-wrap align-items-center justify-content-between gap-3"
                  style={{
                    background: isMe ? 'rgba(37, 99, 235, 0.06)' : 'var(--bs-body-bg)',
                    border: isMe ? '1px solid rgba(37, 99, 235, 0.32)' : '1px solid var(--border, #e2e8f0)'
                  }}
                >
                  <div className="d-flex align-items-center gap-3 min-w-0">
                    <span
                      className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0 tabular"
                      style={{
                        width: 30,
                        height: 30,
                        fontSize: '0.76rem',
                        background: medalStyle.bg,
                        color: medalStyle.color,
                        border: `1px solid ${medalStyle.border}`
                      }}
                    >
                      {entry.rank === 1 ? <Crown size={14} /> : `#${entry.rank}`}
                    </span>

                    <UserAvatar
                      src={entry.avatarUrl}
                      name={entry.name}
                      size={36}
                      fontSize="0.78rem"
                    />

                    <div className="min-w-0">
                      <div className="d-flex align-items-center gap-2">
                        <span className="fw-semibold small text-strong text-truncate">
                          {entry.name}
                        </span>
                        {isMe ? (
                          <span
                            className="rounded-pill px-2 py-0 fw-semibold"
                            style={{
                              fontSize: '0.66rem',
                              background: 'rgba(37, 99, 235, 0.14)',
                              color: '#2563eb'
                            }}
                          >
                            You
                          </span>
                        ) : null}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        Lvl {level} · {title}
                      </div>
                    </div>
                  </div>

                  <div className="d-flex flex-column align-items-end gap-1 flex-shrink-0">
                    <span className="fw-bold small tabular text-primary">{entry.xp} XP</span>
                    <div className="d-flex align-items-center gap-2">
                      <div
                        className="rounded-pill overflow-hidden bg-body-tertiary"
                        style={{ width: 76, height: 5 }}
                      >
                        <div
                          className="h-100 rounded-pill"
                          style={{
                            width: `${progress}%`,
                            background: 'linear-gradient(90deg, #2563eb, #06b6d4)'
                          }}
                        />
                      </div>
                      <span className="text-muted tabular" style={{ fontSize: '0.66rem' }}>
                        {100 - progress} to Lvl {level + 1}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {myEntry ? (
          <div className="rounded-3 bg-body-tertiary border px-3 py-2 d-flex align-items-center justify-content-between small">
            <span className="text-muted">Next milestone</span>
            <span className="fw-semibold text-strong tabular">
              {100 - (myEntry.xp % 100)} XP to Level {Math.floor(myEntry.xp / 100) + 2}
            </span>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
