'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  fetchAdminUsers,
  fetchConfigurationMetrics,
  fetchInstitutions,
  fetchModerationTasks,
  fetchPlatformAnalytics,
  fetchReportSummaries,
  AdminUserSummary,
  InstitutionSummary,
  ModerationTask,
  ReportSummary
} from '@/services/adminPortalService';

function AnalyticsSummary({ analytics }: { analytics: ReturnType<typeof fetchPlatformAnalytics> extends Promise<infer T> ? T : never }) {
  return (
    <div className="row g-3">
      <div className="col-6">
        <div className="card tile h-100">
          <div className="card-body">
            <p className="small text-muted mb-2">Active users</p>
            <p className="metric__value m-0">{analytics.activeUsers}</p>
          </div>
        </div>
      </div>
      <div className="col-6">
        <div className="card tile h-100">
          <div className="card-body">
            <p className="small text-muted mb-2">Courses published</p>
            <p className="metric__value m-0">{analytics.coursesPublished}</p>
          </div>
        </div>
      </div>
      <div className="col-6">
        <div className="card tile h-100">
          <div className="card-body">
            <p className="small text-muted mb-2">Daily sessions</p>
            <p className="metric__value m-0">{analytics.dailySessions}</p>
          </div>
        </div>
      </div>
      <div className="col-6">
        <div className="card tile h-100">
          <div className="card-body">
            <p className="small text-muted mb-2">Retention rate</p>
            <p className="metric__value m-0">{analytics.retentionRate}%</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminPortal() {
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionSummary[]>([]);
  const [configuration, setConfiguration] = useState<Array<{ label: string; value: string; description: string }>>([]);
  const [moderation, setModeration] = useState<ModerationTask[]>([]);
  const [analytics, setAnalytics] = useState<Awaited<ReturnType<typeof fetchPlatformAnalytics>> | null>(null);
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [userData, institutionData, configData, moderationData, analyticsData, reportData] = await Promise.all([
          fetchAdminUsers(),
          fetchInstitutions(),
          fetchConfigurationMetrics(),
          fetchModerationTasks(),
          fetchPlatformAnalytics(),
          fetchReportSummaries()
        ]);
        setUsers(userData);
        setInstitutions(institutionData);
        setConfiguration(configData);
        setModeration(moderationData);
        setAnalytics(analyticsData);
        setReports(reportData);
      } catch (err) {
        setError((err as Error)?.message ?? 'Unable to load admin portal data.');
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return (
    <div className="mb-5" id="admin-portal">
      {error ? (
        <div className="alert alert-danger mb-4" role="alert">
          {error}
        </div>
      ) : null}
      {loading ? (
        <p className="small text-muted mb-3">Loading administration data…</p>
      ) : null}
      <div className="row g-4 mb-4">
        <div className="col-lg-8">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>User management</CardTitle>
              <CardDescription>View and manage platform users across roles.</CardDescription>
            </CardHeader>
            <div className="table-responsive px-3 pb-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last login</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.role}</TableCell>
                      <TableCell>
                        <Badge variant={user.status === 'active' ? 'success' : user.status === 'pending' ? 'warning' : 'muted'}>
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{user.lastLogin}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>

        <div className="col-lg-4">
          <Card className="h-100" id="institutions">
            <CardHeader>
              <CardTitle>Institution management</CardTitle>
              <CardDescription>Monitor institution activity and course adoption.</CardDescription>
            </CardHeader>
            <div className="card-body pt-0">
              {institutions.map((institution) => (
                <div key={institution.id} className="card tile mb-3">
                  <div className="card-body">
                    <div className="d-flex align-items-center justify-content-between mb-3 gap-3">
                      <div>
                        <p className="fw-semibold mb-1">{institution.name}</p>
                        <p className="small text-muted mb-0">{institution.region}</p>
                      </div>
                      <Badge variant={institution.status === 'active' ? 'success' : 'secondary'}>{institution.status}</Badge>
                    </div>
                    <div className="row g-2 small text-muted">
                      <div className="col-6">{institution.courses} courses</div>
                      <div className="col-6">{institution.activeUsers} active users</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <div className="row g-4 mb-4" id="configuration">
        <div className="col-lg-8">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>System configuration</CardTitle>
              <CardDescription>Track essential platform settings and operational metrics.</CardDescription>
            </CardHeader>
            <div className="card-body pt-0">
              {configuration.map((item) => (
                <div key={item.label} className="card tile mb-3">
                  <div className="card-body">
                    <p className="small text-muted mb-1">{item.label}</p>
                    <p className="h6 mb-1">{item.value}</p>
                    <p className="small text-muted mb-0">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="col-lg-4">
          <Card className="h-100" id="moderation">
            <CardHeader>
              <CardTitle>Content moderation</CardTitle>
              <CardDescription>Review flagged items and pending content tasks.</CardDescription>
            </CardHeader>
            <div className="table-responsive px-3 pb-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Content</TableHead>
                    <TableHead>Course</TableHead>
                    <TableHead>Submitted by</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Assigned</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {moderation.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>{item.contentTitle}</TableCell>
                      <TableCell>{item.course}</TableCell>
                      <TableCell>{item.submittedBy}</TableCell>
                      <TableCell>
                        <Badge variant={item.status === 'resolved' ? 'success' : item.status === 'review' ? 'warning' : 'secondary'}>
                          {item.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{item.assigned}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </div>
      </div>

      <div className="row g-4" id="analytics">
        <div className="col-lg-8">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>Platform analytics</CardTitle>
              <CardDescription>Analyze engagement, adoption, and system usage.</CardDescription>
            </CardHeader>
            <div className="card-body pt-0">
              {analytics ? <AnalyticsSummary analytics={analytics} /> : <p className="small text-muted">Loading analytics…</p>}
            </div>
          </Card>
        </div>

        <div className="col-lg-4">
          <Card className="h-100" id="reports">
            <CardHeader>
              <CardTitle>Reporting</CardTitle>
              <CardDescription>Latest generated reports and scheduling status.</CardDescription>
            </CardHeader>
            <div className="card-body pt-0">
              {reports.map((report) => (
                <div key={report.id} className="card tile mb-3">
                  <div className="card-body">
                    <div className="d-flex align-items-center justify-content-between gap-3 mb-3">
                      <div>
                        <p className="fw-semibold mb-1">{report.title}</p>
                        <p className="small text-muted mb-0">{report.category}</p>
                      </div>
                      <Badge variant={report.status === 'ready' ? 'success' : report.status === 'scheduled' ? 'warning' : 'secondary'}>
                        {report.status}
                      </Badge>
                    </div>
                    <div className="d-flex align-items-center justify-content-between gap-3 small text-muted">
                      <p className="mb-0">Updated {report.updatedAt}</p>
                      <Link href="/admin/reports" className="text-decoration-none text-primary">
                        View report
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
