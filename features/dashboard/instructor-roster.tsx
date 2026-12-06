'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, Skeleton, SkeletonRows } from '@/components/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserAvatar } from '@/components/ui/user-avatar';
import {
  AtRiskLearnerAlert,
  CourseReportStat,
  fetchInstructorReport,
  StudentRosterRow
} from '@/services/instructorReportService';
import { downloadCsv } from '@/utils/csvExport';

export function InstructorRoster() {
  const [courseStats, setCourseStats] = useState<CourseReportStat[]>([]);
  const [roster, setRoster] = useState<StudentRosterRow[]>([]);
  const [atRiskLearners, setAtRiskLearners] = useState<AtRiskLearnerAlert[]>([]);
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'medium'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInstructorReport()
      .then((data) => {
        setCourseStats(data.courseStats);
        setRoster(data.studentRoster);
        setAtRiskLearners(data.atRiskLearners ?? []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filteredAlerts = useMemo(() => {
    if (riskFilter === 'all') return atRiskLearners;
    return atRiskLearners.filter((item) => item.riskLevel === riskFilter);
  }, [atRiskLearners, riskFilter]);

  return (
    <div className="d-grid gap-4 mb-5">
      <Card>
        <CardHeader className="d-flex flex-row flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <div className="d-flex align-items-center gap-2">
              <AlertTriangle size={18} style={{ color: 'var(--warning)' }} />
              <CardTitle className="mb-0">At-risk learner alerts</CardTitle>
              {!loading ? (
                <Badge variant={atRiskLearners.length > 0 ? 'warning' : 'success'}>
                  {atRiskLearners.length} flagged
                </Badge>
              ) : null}
            </div>
            <CardDescription className="mt-1">
              Students with quiz averages below 70%, stalled progress under 35%, or missed attendance sessions.
            </CardDescription>
          </div>
          <div className="d-flex flex-wrap align-items-center gap-2">
            {(['all', 'high', 'medium'] as const).map((level) => (
              <Button
                key={level}
                type="button"
                size="sm"
                variant={riskFilter === level ? 'default' : 'secondary'}
                onClick={() => setRiskFilter(level)}
              >
                {level === 'all' ? 'All' : level === 'high' ? 'High risk' : 'Medium risk'}
              </Button>
            ))}
            <Button
              size="sm"
              variant="secondary"
              disabled={filteredAlerts.length === 0}
              onClick={() =>
                downloadCsv('at-risk-learners.csv', filteredAlerts, [
                  { header: 'Student', accessor: (r) => r.studentName },
                  { header: 'Email', accessor: (r) => r.email },
                  { header: 'Course', accessor: (r) => r.courseTitle },
                  { header: 'Risk Level', accessor: (r) => r.riskLevel },
                  { header: 'Progress (%)', accessor: (r) => r.progress },
                  { header: 'Avg Score (%)', accessor: (r) => r.avgScore ?? '—' },
                  { header: 'Missed Sessions', accessor: (r) => r.missedSessions },
                  { header: 'Flags', accessor: (r) => r.reasons.join('; ') }
                ])
              }
            >
              <Download size={14} className="me-1" /> Export CSV
            </Button>
          </div>
        </CardHeader>
        <div className="card-body pt-0">
          {loading ? (
            <SkeletonRows count={3} />
          ) : filteredAlerts.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title={
                atRiskLearners.length === 0
                  ? 'All enrolled learners are on track'
                  : 'No learners match this risk filter'
              }
              description={
                atRiskLearners.length === 0
                  ? 'No students currently show low quiz averages, stalled progress, or missed attendance.'
                  : 'Switch the risk filter above to inspect all flagged learners.'
              }
            />
          ) : (
            <div className="d-grid gap-2">
              {filteredAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="d-flex flex-column flex-md-row align-items-start align-items-md-center justify-content-between gap-3 rounded-3 border p-3"
                >
                  <div className="d-flex align-items-center gap-3 min-w-0">
                    <UserAvatar
                      src={alert.avatarUrl}
                      name={alert.studentName}
                      size={34}
                      fontSize="0.75rem"
                      className="avatar--sm"
                    />
                    <div className="min-w-0">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="fw-semibold text-strong">{alert.studentName}</span>
                        <Badge variant={alert.riskLevel === 'high' ? 'danger' : 'warning'}>
                          {alert.riskLevel === 'high' ? 'High risk' : 'Medium risk'}
                        </Badge>
                      </div>
                      <p className="small text-muted mb-0 text-truncate">
                        {alert.courseTitle} · {alert.email}
                      </p>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    {alert.reasons.map((reason) => (
                      <Badge key={reason} variant="secondary">
                        {reason}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Course performance</CardTitle>
          <CardDescription>Live enrollment counts, average progress, and quiz scores per course.</CardDescription>
        </CardHeader>
        <div className="table-responsive px-3 pb-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Enrolled</TableHead>
                <TableHead>Avg. progress</TableHead>
                <TableHead>Avg. score</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <TableRow key={`stats-skeleton-${index}`}>
                    <TableCell><Skeleton width="65%" height={15} /></TableCell>
                    <TableCell><Skeleton width={64} height={15} /></TableCell>
                    <TableCell><Skeleton width={32} height={15} /></TableCell>
                    <TableCell><Skeleton width={40} height={15} /></TableCell>
                    <TableCell><Skeleton width={40} height={15} /></TableCell>
                    <TableCell><Skeleton width={68} height={22} /></TableCell>
                  </TableRow>
                ))
              ) : courseStats.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center small text-muted">
                    No courses found.
                  </TableCell>
                </TableRow>
              ) : (
                courseStats.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="fw-semibold">{row.title}</TableCell>
                    <TableCell className="text-capitalize">{row.level}</TableCell>
                    <TableCell>{row.enrollments}</TableCell>
                    <TableCell>{row.avgProgress}%</TableCell>
                    <TableCell>{row.avgScore !== null ? `${row.avgScore}%` : '—'}</TableCell>
                    <TableCell>
                      <Badge variant={row.status === 'published' ? 'success' : 'secondary'}>
                        {row.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Card>
        <CardHeader className="d-flex flex-row align-items-center justify-content-between gap-2">
          <div>
            <CardTitle>Enrolled student roster</CardTitle>
            <CardDescription>Track individual student progress across your courses.</CardDescription>
          </div>
          <Button
            size="sm"
            variant="secondary"
            disabled={roster.length === 0}
            onClick={() =>
              downloadCsv('student-roster.csv', roster, [
                { header: 'Student', accessor: (r) => r.studentName },
                { header: 'Email', accessor: (r) => r.email },
                { header: 'Course', accessor: (r) => r.courseTitle },
                { header: 'Progress (%)', accessor: (r) => r.progress },
                { header: 'Status', accessor: (r) => r.status }
              ])
            }
          >
            <Download size={14} className="me-1" /> Export CSV
          </Button>
        </CardHeader>
        <div className="table-responsive px-3 pb-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roster.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center small text-muted">
                    No enrolled students yet.
                  </TableCell>
                </TableRow>
              ) : (
                roster.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="fw-semibold">
                      <div className="d-flex align-items-center gap-2">
                        <UserAvatar src={row.avatarUrl} name={row.studentName} size={26} fontSize="0.68rem" className="avatar--sm" />
                        <span>{row.studentName}</span>
                      </div>
                    </TableCell>
                    <TableCell>{row.email}</TableCell>
                    <TableCell>{row.courseTitle}</TableCell>
                    <TableCell>{row.progress}%</TableCell>
                    <TableCell>
                      <Badge variant={row.status === 'completed' ? 'success' : 'secondary'}>
                        {row.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
