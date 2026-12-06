'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  CourseReportStat,
  fetchInstructorReport,
  StudentRosterRow
} from '@/services/instructorReportService';
import { downloadCsv } from '@/utils/csvExport';

export function InstructorRoster() {
  const [courseStats, setCourseStats] = useState<CourseReportStat[]>([]);
  const [roster, setRoster] = useState<StudentRosterRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInstructorReport()
      .then((data) => {
        setCourseStats(data.courseStats);
        setRoster(data.studentRoster);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="d-grid gap-4 mb-5">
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
                <TableRow>
                  <TableCell colSpan={6} className="text-center small text-muted">
                    Loading course analytics…
                  </TableCell>
                </TableRow>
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
                        <span
                          className="avatar avatar--sm overflow-hidden flex-shrink-0"
                          style={{ width: 26, height: 26, fontSize: '0.68rem' }}
                        >
                          {row.avatarUrl ? (
                            <img src={row.avatarUrl} alt="" className="w-100 h-100 object-fit-cover" />
                          ) : (
                            row.studentName.slice(0, 2).toUpperCase()
                          )}
                        </span>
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
