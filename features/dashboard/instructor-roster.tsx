'use client';

import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, GraduationCap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { EmptyState, Skeleton, SkeletonRows } from '@/components/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserAvatar } from '@/components/ui/user-avatar';
import { computeLetterGrade } from '@/lib/finalGrades';
import {
  AtRiskLearnerAlert,
  CourseReportStat,
  fetchInstructorReport,
  saveStudentFinalGrade,
  StudentRosterRow
} from '@/services/instructorReportService';
import { downloadCsv } from '@/utils/csvExport';

export function InstructorRoster() {
  const [courseStats, setCourseStats] = useState<CourseReportStat[]>([]);
  const [roster, setRoster] = useState<StudentRosterRow[]>([]);
  const [atRiskLearners, setAtRiskLearners] = useState<AtRiskLearnerAlert[]>([]);
  const [riskFilter, setRiskFilter] = useState<'all' | 'high' | 'medium'>('all');
  const [gradeInputs, setGradeInputs] = useState<Record<string, string>>({});
  const [remarkInputs, setRemarkInputs] = useState<Record<string, string>>({});
  const [savingGradeId, setSavingGradeId] = useState<string | null>(null);
  const [gradeNotice, setGradeNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInstructorReport()
      .then((data) => {
        setCourseStats(data.courseStats);
        setRoster(data.studentRoster);
        setAtRiskLearners(data.atRiskLearners ?? []);
        const nextGrades: Record<string, string> = {};
        const nextRemarks: Record<string, string> = {};
        for (const row of data.studentRoster) {
          nextGrades[row.id] =
            row.finalGrade !== null && row.finalGrade !== undefined ? String(row.finalGrade) : '';
          nextRemarks[row.id] = row.gradeRemarks ?? '';
        }
        setGradeInputs(nextGrades);
        setRemarkInputs(nextRemarks);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSaveFinalGrade = async (row: StudentRosterRow) => {
    const raw = gradeInputs[row.id]?.trim() ?? '';
    const parsedGrade = raw === '' ? null : Number(raw);
    if (parsedGrade !== null && (!Number.isFinite(parsedGrade) || parsedGrade < 0 || parsedGrade > 100)) {
      setGradeNotice(`Final grade for ${row.studentName} must be between 0 and 100.`);
      return;
    }

    setSavingGradeId(row.id);
    setGradeNotice(null);
    try {
      const saved = await saveStudentFinalGrade({
        enrollment_id: row.id,
        final_grade: parsedGrade,
        remarks: remarkInputs[row.id] ?? ''
      });
      setRoster((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? {
                ...item,
                finalGrade: saved.finalGrade,
                letterGrade: saved.letterGrade,
                gradeRemarks: saved.gradeRemarks,
                gradedAt: saved.gradedAt
              }
            : item
        )
      );
      setGradeNotice(
        saved.finalGrade !== null
          ? `Saved final grade ${saved.finalGrade}% (${saved.letterGrade}) for ${row.studentName}.`
          : `Cleared final grade for ${row.studentName}.`
      );
    } catch (err) {
      setGradeNotice((err as Error)?.message ?? 'Unable to save final grade.');
    } finally {
      setSavingGradeId(null);
    }
  };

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
        <CardHeader className="d-flex flex-row flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <div className="d-flex align-items-center gap-2">
              <GraduationCap size={18} style={{ color: 'var(--primary)' }} />
              <CardTitle className="mb-0">Enrolled student roster &amp; final grades</CardTitle>
            </div>
            <CardDescription className="mt-1">
              Track individual student progress and assign official final course grades (visible to students).
            </CardDescription>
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
                { header: 'Final Grade (%)', accessor: (r) => r.finalGrade ?? '' },
                { header: 'Letter Grade', accessor: (r) => r.letterGrade ?? '' },
                { header: 'Remarks', accessor: (r) => r.gradeRemarks ?? '' },
                { header: 'Status', accessor: (r) => r.status }
              ])
            }
          >
            <Download size={14} className="me-1" /> Export CSV
          </Button>
        </CardHeader>
        <div className="table-responsive px-3 pb-3">
          {gradeNotice ? <p className="small text-muted mb-2">{gradeNotice}</p> : null}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Progress</TableHead>
                <TableHead>Final Grade (%)</TableHead>
                <TableHead>Remarks</TableHead>
                <TableHead className="text-end">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {roster.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center small text-muted">
                    No enrolled students yet.
                  </TableCell>
                </TableRow>
              ) : (
                roster.map((row) => {
                  const rawInput = gradeInputs[row.id] ?? '';
                  const numericPreview = rawInput.trim() !== '' ? Number(rawInput) : null;
                  const letterPreview =
                    numericPreview !== null && Number.isFinite(numericPreview) && numericPreview >= 0 && numericPreview <= 100
                      ? computeLetterGrade(numericPreview)
                      : row.letterGrade;

                  return (
                    <TableRow key={row.id}>
                      <TableCell className="fw-semibold">
                        <div className="d-flex align-items-center gap-2">
                          <UserAvatar src={row.avatarUrl} name={row.studentName} size={26} fontSize="0.68rem" className="avatar--sm" />
                          <div>
                            <div>{row.studentName}</div>
                            <div className="small fw-normal text-muted">{row.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>{row.courseTitle}</div>
                        <Badge variant={row.status === 'completed' ? 'success' : 'secondary'}>
                          {row.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{row.progress}%</TableCell>
                      <TableCell style={{ minWidth: 140 }}>
                        <div className="d-flex align-items-center gap-2">
                          <Input
                            type="number"
                            min={0}
                            max={100}
                            step="0.5"
                            placeholder="0-100"
                            aria-label={`Final grade for ${row.studentName}`}
                            value={rawInput}
                            onChange={(e) =>
                              setGradeInputs((prev) => ({ ...prev, [row.id]: e.target.value }))
                            }
                            style={{ maxWidth: 88 }}
                          />
                          {letterPreview ? (
                            <Badge variant={numericPreview !== null && numericPreview < 70 ? 'warning' : 'success'}>
                              {letterPreview}
                            </Badge>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell style={{ minWidth: 180 }}>
                        <Input
                          type="text"
                          placeholder="Optional remarks"
                          aria-label={`Grade remarks for ${row.studentName}`}
                          value={remarkInputs[row.id] ?? ''}
                          onChange={(e) =>
                            setRemarkInputs((prev) => ({ ...prev, [row.id]: e.target.value }))
                          }
                        />
                      </TableCell>
                      <TableCell className="text-end">
                        <Button
                          type="button"
                          size="sm"
                          disabled={savingGradeId === row.id}
                          onClick={() => handleSaveFinalGrade(row)}
                        >
                          {savingGradeId === row.id ? 'Saving…' : 'Save grade'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
