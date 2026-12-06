'use client';

import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Building2, Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { EmptyState, SkeletonCards, SkeletonRows } from '@/components/skeleton';
import { parseBulkUsersCsv } from '@/lib/csvUserImport';
import { downloadCsv } from '@/utils/csvExport';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { UserAvatar } from '@/components/ui/user-avatar';
import {
  AdminUserSummary,
  bulkImportAdminUsers,
  createAdminUser,
  createInstitution,
  deleteAdminUser,
  deleteInstitution,
  fetchAdminUsers,
  fetchConfigurationMetrics,
  fetchInstitutions,
  fetchModerationTasks,
  fetchPlatformAnalytics,
  fetchReportSummaries,
  InstitutionSummary,
  moderateContentItem,
  ModerationTask,
  PlatformAnalytics,
  ReportSummary,
  updateAdminUser
} from '@/services/adminPortalService';

function AnalyticsSummary({ analytics }: { analytics: PlatformAnalytics }) {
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
            <p className="small text-muted mb-2">Total courses / assessments</p>
            <p className="metric__value m-0">
              {analytics.totalCourses} / {analytics.totalAssessments}
            </p>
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

export type AdminSection =
  | 'all'
  | 'users'
  | 'institutions'
  | 'configuration'
  | 'moderation'
  | 'analytics'
  | 'reports';

export function AdminPortal({ section = 'all' }: { section?: AdminSection }) {
  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionSummary[]>([]);
  const [configuration, setConfiguration] = useState<Array<{ label: string; value: string; description: string }>>([]);
  const [moderation, setModeration] = useState<ModerationTask[]>([]);
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ label: string; onConfirm: () => Promise<void> } | null>(null);

  const [createUserOpen, setCreateUserOpen] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'instructor' | 'administrator'>('all');
  const [newUser, setNewUser] = useState<{
    firstName: string;
    lastName: string;
    email: string;
    role: 'student' | 'instructor' | 'administrator';
    password: string;
  }>({
    firstName: '',
    lastName: '',
    email: '',
    role: 'student',
    password: 'Password123!'
  });

  const [editingUser, setEditingUser] = useState<AdminUserSummary | null>(null);

  const [createInstOpen, setCreateInstOpen] = useState(false);
  const [newInstitution, setNewInstitution] = useState({ name: '', website: '' });
  const [activeReport, setActiveReport] = useState<ReportSummary | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('');
  const [importPassword, setImportPassword] = useState('Password123!');

  const parsedCsv = useMemo(() => parseBulkUsersCsv(importCsvText), [importCsvText]);

  const handleCsvFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportCsvText(text);
    event.target.value = '';
  };

  const handleBulkImport = async () => {
    if (parsedCsv.validUsers.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      const result = await bulkImportAdminUsers(parsedCsv.validUsers, importPassword);
      setImportOpen(false);
      setImportCsvText('');
      setStatusMessage(
        `Imported ${result.createdCount} user${result.createdCount === 1 ? '' : 's'}${
          result.skippedCount > 0 ? ` (${result.skippedCount} skipped as duplicate/existing)` : ''
        }.`
      );
      await load();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to import CSV users.');
    } finally {
      setSaving(false);
    }
  };

  const load = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateUser = async () => {
    if (!newUser.email.trim() || !newUser.firstName.trim() || !newUser.lastName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createAdminUser(newUser);
      setCreateUserOpen(false);
      setNewUser({ firstName: '', lastName: '', email: '', role: 'student', password: 'Password123!' });
      setStatusMessage('User account created.');
      await load();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to create user.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUserEdit = async () => {
    if (!editingUser) return;
    setSaving(true);
    setError(null);
    try {
      await updateAdminUser({
        id: editingUser.id,
        firstName: editingUser.firstName,
        lastName: editingUser.lastName,
        role: editingUser.role
      });
      setEditingUser(null);
      setStatusMessage('User updated.');
      await load();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to update user.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteUser = (user: AdminUserSummary) => {
    setPendingDelete({
      label: `user ${user.email}`,
      onConfirm: async () => {
        setSaving(true);
        setError(null);
        try {
          await deleteAdminUser(user.id);
          setStatusMessage(`User ${user.email} deleted.`);
          await load();
        } catch (err) {
          setError((err as Error)?.message ?? 'Unable to delete user.');
        } finally {
          setSaving(false);
        }
      }
    });
  };

  const handleCreateInstitution = async () => {
    if (!newInstitution.name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createInstitution(newInstitution);
      setCreateInstOpen(false);
      setNewInstitution({ name: '', website: '' });
      setStatusMessage('Institution added.');
      await load();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to create institution.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteInstitution = (inst: InstitutionSummary) => {
    setPendingDelete({
      label: `institution "${inst.name}"`,
      onConfirm: async () => {
        setSaving(true);
        setError(null);
        try {
          await deleteInstitution(inst.id);
          setStatusMessage(`Institution "${inst.name}" deleted.`);
          await load();
        } catch (err) {
          setError((err as Error)?.message ?? 'Unable to delete institution.');
        } finally {
          setSaving(false);
        }
      }
    });
  };

  const handleModerate = async (item: ModerationTask, status: 'published' | 'draft' | 'archived') => {
    setSaving(true);
    setError(null);
    try {
      await moderateContentItem(item.kind, item.id, status);
      setStatusMessage(`Updated "${item.contentTitle}" to ${status}.`);
      await load();
    } catch (err) {
      setError((err as Error)?.message ?? 'Unable to update content status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-5" id="admin-portal">
      {error ? (
        <div className="alert alert-danger mb-4" role="alert">
          {error}
        </div>
      ) : null}
      {statusMessage ? (
        <div className="alert alert-info d-flex align-items-center justify-content-between mb-4" role="status">
          <span>{statusMessage}</span>
          <Button variant="ghost" size="sm" onClick={() => setStatusMessage(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}
      {loading ? (
        <div className="mb-4">
          <SkeletonCards count={3} />
        </div>
      ) : null}

      {section === 'all' || section === 'users' || section === 'institutions' ? (
        <div className="row g-4 mb-4">
          {section === 'all' || section === 'users' ? (
            <div className={section === 'all' ? 'col-lg-8' : 'col-12'}>
              <Card className="h-100">
                <CardHeader className="d-flex flex-row flex-wrap align-items-center justify-content-between gap-3">
                  <div>
                    <CardTitle>User management</CardTitle>
                    <CardDescription>View, create, edit roles, and remove platform users.</CardDescription>
                  </div>
                  <div className="d-flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        downloadCsv('users-export.csv', users, [
                          { header: 'Name', accessor: (u) => u.name },
                          { header: 'Email', accessor: (u) => u.email },
                          { header: 'Role', accessor: (u) => u.role },
                          { header: 'Status', accessor: (u) => u.status },
                          { header: 'Last seen', accessor: (u) => u.lastLogin }
                        ])
                      }
                    >
                      <Download size={14} className="me-1" /> Export CSV
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setImportOpen(true)}
                    >
                      <Upload size={14} className="me-1" /> Import CSV
                    </Button>
                    <Button size="sm" onClick={() => setCreateUserOpen(true)}>
                      <Plus size={14} className="me-1" /> Add user
                    </Button>
                  </div>
                </CardHeader>
                <div className="px-3 pb-2 d-flex flex-wrap gap-2">
                  <Input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name or email..."
                    aria-label="Search users"
                    style={{ maxWidth: 280 }}
                  />
                  <div style={{ minWidth: 160 }}>
                    <Select
                      value={roleFilter}
                      onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
                      aria-label="Filter by role"
                    >
                      <option value="all">All roles</option>
                      <option value="student">Student</option>
                      <option value="instructor">Instructor</option>
                      <option value="administrator">Administrator</option>
                    </Select>
                  </div>
                </div>
                <div className="table-responsive px-3 pb-3">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last seen</TableHead>
                        <TableHead className="text-end">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users
                        .filter((user) => {
                          const matchesRole = roleFilter === 'all' || user.role === roleFilter;
                          const q = userSearch.trim().toLowerCase();
                          const matchesQuery =
                            !q ||
                            user.name.toLowerCase().includes(q) ||
                            user.email.toLowerCase().includes(q);
                          return matchesRole && matchesQuery;
                        })
                        .map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div className="d-flex align-items-center gap-2">
                              <UserAvatar src={user.avatarUrl} name={user.name} size={28} fontSize="0.7rem" className="avatar--sm" />
                              <span>{user.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell className="text-capitalize">{user.role}</TableCell>
                          <TableCell>
                            <Badge variant={user.status === 'active' ? 'success' : user.status === 'pending' ? 'warning' : 'muted'}>
                              {user.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{user.lastLogin}</TableCell>
                          <TableCell className="text-end">
                            <div className="d-inline-flex gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Edit ${user.email}`}
                                onClick={() => setEditingUser(user)}
                              >
                                <Pencil size={13} />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Delete ${user.email}`}
                                onClick={() => handleDeleteUser(user)}
                                disabled={saving}
                              >
                                <Trash2 size={13} />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </div>
          ) : null}

          {section === 'all' || section === 'institutions' ? (
            <div className={section === 'all' ? 'col-lg-4' : 'col-12'}>
              <Card className="h-100" id="institutions">
                <CardHeader className="d-flex flex-row align-items-center justify-content-between gap-2">
                  <div>
                    <CardTitle>Institution management</CardTitle>
                    <CardDescription>Monitor institutions and course adoption.</CardDescription>
                  </div>
                  <Button size="sm" variant="secondary" onClick={() => setCreateInstOpen(true)}>
                    <Plus size={14} className="me-1" /> Add
                  </Button>
                </CardHeader>
                <div className="card-body pt-0">
                  {loading ? (
                    <SkeletonRows count={3} />
                  ) : institutions.length === 0 ? (
                    <EmptyState
                      icon={Building2}
                      title="No institutions found"
                      description="Add an institution to start managing campus cohorts."
                    />
                  ) : (
                    institutions.map((institution) => (
                      <div key={institution.id} className="card tile mb-3">
                        <div className="card-body">
                          <div className="d-flex align-items-center justify-content-between mb-3 gap-3">
                            <div>
                              <p className="fw-semibold mb-1">{institution.name}</p>
                              <p className="small text-muted mb-0">{institution.region}</p>
                            </div>
                            <div className="d-flex align-items-center gap-2">
                              <Badge variant={institution.status === 'active' ? 'success' : 'secondary'}>{institution.status}</Badge>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                aria-label={`Delete ${institution.name}`}
                                onClick={() => handleDeleteInstitution(institution)}
                                disabled={saving}
                              >
                                <Trash2 size={13} />
                              </Button>
                            </div>
                          </div>
                          <div className="row g-2 small text-muted">
                            <div className="col-6">{institution.courses} courses</div>
                            <div className="col-6">{institution.activeUsers} active users</div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}

      {section === 'all' || section === 'configuration' || section === 'moderation' ? (
        <div className="row g-4 mb-4" id="configuration">
          {section === 'all' || section === 'configuration' ? (
            <div className={section === 'all' ? 'col-lg-6' : 'col-12'}>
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
          ) : null}

          {section === 'all' || section === 'moderation' ? (
            <div className={section === 'all' ? 'col-lg-6' : 'col-12'}>
              <Card className="h-100" id="moderation">
                <CardHeader>
                  <CardTitle>Content moderation</CardTitle>
                  <CardDescription>Publish, unpublish, or archive courses and assessments.</CardDescription>
                </CardHeader>
                <div className="table-responsive px-3 pb-3">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Content</TableHead>
                        <TableHead>Author</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-end">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {moderation.map((item) => (
                        <TableRow key={`${item.kind}-${item.id}`}>
                          <TableCell>
                            <span className="fw-semibold d-block">{item.contentTitle}</span>
                            <span className="text-muted small text-capitalize">{item.kind} · {item.course}</span>
                          </TableCell>
                          <TableCell>{item.submittedBy}</TableCell>
                          <TableCell>
                            <Badge variant={item.status === 'published' ? 'success' : item.status === 'draft' ? 'warning' : 'secondary'}>
                              {item.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-end">
                            <div className="d-inline-flex gap-1">
                              {item.status !== 'published' ? (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => handleModerate(item, 'published')}
                                  disabled={saving}
                                >
                                  Publish
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleModerate(item, 'draft')}
                                  disabled={saving}
                                >
                                  Unpublish
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}

      {section === 'all' || section === 'analytics' || section === 'reports' ? (
        <div className="row g-4" id="analytics">
          {section === 'all' || section === 'analytics' ? (
            <div className={section === 'all' ? 'col-lg-8' : 'col-12'}>
              <Card className="h-100">
                <CardHeader>
                  <CardTitle>Platform analytics</CardTitle>
                  <CardDescription>Live engagement, adoption, and catalog metrics from SQLite.</CardDescription>
                </CardHeader>
                <div className="card-body pt-0">
                  {analytics ? <AnalyticsSummary analytics={analytics} /> : <SkeletonRows count={4} />}
                </div>
              </Card>
            </div>
          ) : null}

          {section === 'all' || section === 'reports' ? (
            <div className={section === 'all' ? 'col-lg-4' : 'col-12'}>
              <Card className="h-100" id="reports">
                <CardHeader>
                  <CardTitle>Reporting</CardTitle>
                  <CardDescription>Latest generated reports from live platform data.</CardDescription>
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
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveReport(report)}
                          >
                            View report
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          ) : null}
        </div>
      ) : null}

      <Dialog open={createUserOpen} onOpenChange={setCreateUserOpen} title="Add platform user">
        <div className="d-grid gap-3">
          <div className="row g-3">
            <div className="col-6">
              <label className="small text-muted d-block">
                First name
                <Input
                  value={newUser.firstName}
                  onChange={(e) => setNewUser({ ...newUser, firstName: e.target.value })}
                />
              </label>
            </div>
            <div className="col-6">
              <label className="small text-muted d-block">
                Last name
                <Input
                  value={newUser.lastName}
                  onChange={(e) => setNewUser({ ...newUser, lastName: e.target.value })}
                />
              </label>
            </div>
          </div>
          <label className="small text-muted">
            Email address
            <Input
              type="email"
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            />
          </label>
          <div className="row g-3">
            <div className="col-6">
              <label className="small text-muted d-block">
                Role
                <Select
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser({
                      ...newUser,
                      role: e.target.value as 'student' | 'instructor' | 'administrator'
                    })
                  }
                >
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                  <option value="administrator">Administrator</option>
                </Select>
              </label>
            </div>
            <div className="col-6">
              <label className="small text-muted d-block">
                Initial password
                <Input
                  type="text"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                />
              </label>
            </div>
          </div>
          <div className="d-flex justify-content-end gap-2 mt-2">
            <Button variant="ghost" onClick={() => setCreateUserOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateUser}
              disabled={saving || !newUser.email.trim() || !newUser.firstName.trim() || !newUser.lastName.trim()}
            >
              {saving ? 'Creating…' : 'Create user'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(editingUser)}
        onOpenChange={(open) => {
          if (!open) setEditingUser(null);
        }}
        title="Edit user"
      >
        {editingUser ? (
          <div className="d-grid gap-3">
            <div className="row g-3">
              <div className="col-6">
                <label className="small text-muted d-block">
                  First name
                  <Input
                    value={editingUser.firstName ?? ''}
                    onChange={(e) => setEditingUser({ ...editingUser, firstName: e.target.value })}
                  />
                </label>
              </div>
              <div className="col-6">
                <label className="small text-muted d-block">
                  Last name
                  <Input
                    value={editingUser.lastName ?? ''}
                    onChange={(e) => setEditingUser({ ...editingUser, lastName: e.target.value })}
                  />
                </label>
              </div>
            </div>
            <label className="small text-muted">
              Role
              <Select
                value={editingUser.role}
                onChange={(e) =>
                  setEditingUser({
                    ...editingUser,
                    role: e.target.value as AdminUserSummary['role']
                  })
                }
              >
                <option value="student">Student</option>
                <option value="instructor">Instructor</option>
                <option value="administrator">Administrator</option>
              </Select>
            </label>
            <div className="d-flex justify-content-end gap-2 mt-2">
              <Button variant="ghost" onClick={() => setEditingUser(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveUserEdit} disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>

      <Dialog open={createInstOpen} onOpenChange={setCreateInstOpen} title="Add institution">
        <div className="d-grid gap-3">
          <label className="small text-muted">
            Institution name
            <Input
              value={newInstitution.name}
              onChange={(e) => setNewInstitution({ ...newInstitution, name: e.target.value })}
              placeholder="e.g. Saint Francis North Campus"
            />
          </label>
          <label className="small text-muted">
            Website or region
            <Input
              value={newInstitution.website}
              onChange={(e) => setNewInstitution({ ...newInstitution, website: e.target.value })}
              placeholder="https://..."
            />
          </label>
          <div className="d-flex justify-content-end gap-2 mt-2">
            <Button variant="ghost" onClick={() => setCreateInstOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateInstitution} disabled={saving || !newInstitution.name.trim()}>
              {saving ? 'Saving…' : 'Add institution'}
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(activeReport)}
        onOpenChange={(open) => {
          if (!open) setActiveReport(null);
        }}
        title={activeReport?.title ?? 'Report'}
      >
        {activeReport ? (
          <div className="d-grid gap-3">
            <div className="d-flex align-items-center gap-2">
              <Badge variant="secondary">{activeReport.category}</Badge>
              <Badge variant="success">{activeReport.status}</Badge>
              <span className="small text-muted">Updated {activeReport.updatedAt}</span>
            </div>
            <p className="mb-0">{activeReport.summary}</p>
            <div className="d-flex justify-content-end">
              <Button variant="ghost" onClick={() => setActiveReport(null)}>
                Close
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Confirm deletion"
        description="This action cannot be undone."
      >
        <div className="d-grid gap-3">
          <p className="small mb-0">
            Are you sure you want to delete <strong>{pendingDelete?.label}</strong>?
          </p>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="ghost" onClick={() => setPendingDelete(null)} disabled={saving}>
              Cancel
            </Button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={saving}
              onClick={async () => {
                if (!pendingDelete) return;
                const action = pendingDelete.onConfirm;
                setPendingDelete(null);
                await action();
              }}
            >
              {saving ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      </Dialog>
      <Dialog
        open={importOpen}
        onOpenChange={(open) => {
          setImportOpen(open);
          if (!open) setImportCsvText('');
        }}
        title="Bulk import users (CSV)"
        description="Upload a .csv roster with columns: firstName, lastName, email, role."
      >
        <div className="d-grid gap-3">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <label className="btn btn-secondary btn-sm mb-0">
              <Upload size={14} className="me-1" /> Choose .csv file
              <input
                type="file"
                accept=".csv,text/csv"
                className="visually-hidden"
                onChange={handleCsvFileChange}
              />
            </label>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                setImportCsvText(
                  'firstName,lastName,email,role\nAlex,Rivera,alex.new@saintfrancis.edu,student\nElena,Santos,elena.new@saintfrancis.edu,instructor'
                )
              }
            >
              Load sample CSV
            </Button>
          </div>
          <label className="small text-muted">
            Or paste CSV rows
            <textarea
              className="form-control mt-1 font-monospace small"
              rows={4}
              placeholder="firstName,lastName,email,role"
              value={importCsvText}
              onChange={(e) => setImportCsvText(e.target.value)}
            />
          </label>
          <label className="small text-muted">
            Default initial password (min 8 chars)
            <Input
              type="text"
              value={importPassword}
              onChange={(e) => setImportPassword(e.target.value)}
            />
          </label>

          {parsedCsv.rows.length > 0 ? (
            <div className="d-grid gap-2">
              <div className="d-flex align-items-center justify-content-between small">
                <span className="fw-semibold text-strong">
                  Preview ({parsedCsv.validUsers.length} valid, {parsedCsv.errorCount} invalid)
                </span>
              </div>
              <div className="table-responsive" style={{ maxHeight: 220 }}>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Validation</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedCsv.rows.slice(0, 50).map((row) => (
                      <TableRow key={`${row.rowNumber}-${row.email}`}>
                        <TableCell>{row.rowNumber}</TableCell>
                        <TableCell>{`${row.firstName} ${row.lastName}`.trim() || '—'}</TableCell>
                        <TableCell className="text-truncate" style={{ maxWidth: 160 }}>{row.email || '—'}</TableCell>
                        <TableCell className="text-capitalize">{row.role}</TableCell>
                        <TableCell>
                          {row.valid ? (
                            <Badge variant="success">Ready</Badge>
                          ) : (
                            <Badge variant="danger">{row.error}</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          ) : null}

          <div className="d-flex justify-content-end gap-2 mt-1">
            <Button variant="ghost" onClick={() => setImportOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button
              onClick={handleBulkImport}
              disabled={saving || parsedCsv.validUsers.length === 0 || importPassword.trim().length < 8}
            >
              {saving
                ? 'Importing…'
                : `Import ${parsedCsv.validUsers.length} valid user${parsedCsv.validUsers.length === 1 ? '' : 's'}`}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
