export type AdminUserSummary = {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'instructor' | 'administrator';
  status: 'active' | 'pending' | 'suspended';
  lastLogin: string;
};

export type InstitutionSummary = {
  id: string;
  name: string;
  region: string;
  courses: number;
  activeUsers: number;
  status: 'active' | 'offline';
};

export type ConfigurationMetric = {
  label: string;
  value: string;
  description: string;
};

export type ModerationTask = {
  id: string;
  contentTitle: string;
  course: string;
  submittedBy: string;
  status: 'review' | 'flagged' | 'resolved';
  assigned: string;
};

export type PlatformAnalytics = {
  activeUsers: number;
  coursesPublished: number;
  dailySessions: number;
  retentionRate: number;
};

export type ReportSummary = {
  id: string;
  title: string;
  category: string;
  updatedAt: string;
  status: 'ready' | 'scheduled' | 'failed';
};

export async function fetchAdminUsers(): Promise<AdminUserSummary[]> {
  return [
    {
      id: 'user-1',
      name: 'Nina Torres',
      email: 'nina.torres@example.com',
      role: 'student',
      status: 'active',
      lastLogin: 'May 30, 2026'
    },
    {
      id: 'user-2',
      name: 'Jamal Greene',
      email: 'jamal.greene@example.com',
      role: 'instructor',
      status: 'active',
      lastLogin: 'May 31, 2026'
    },
    {
      id: 'user-3',
      name: 'Cassandra Lee',
      email: 'cassandra.lee@example.com',
      role: 'administrator',
      status: 'active',
      lastLogin: 'May 31, 2026'
    }
  ];
}

export async function fetchInstitutions(): Promise<InstitutionSummary[]> {
  return [
    {
      id: 'inst-1',
      name: 'Saint Francis Academy',
      region: 'North America',
      courses: 24,
      activeUsers: 1248,
      status: 'active'
    },
    {
      id: 'inst-2',
      name: 'Global Learning Hub',
      region: 'EMEA',
      courses: 18,
      activeUsers: 892,
      status: 'active'
    }
  ];
}

export async function fetchConfigurationMetrics(): Promise<ConfigurationMetric[]> {
  return [
    {
      label: 'Auth providers',
      value: 'Email, Magic Link, SSO',
      description: 'Login configurations active for the platform.'
    },
    {
      label: 'RLS policies',
      value: '24 active',
      description: 'Row-level security rules currently enforced.'
    },
    {
      label: 'Storage usage',
      value: '137 GB',
      description: 'Total file storage used for course assets.'
    }
  ];
}

export async function fetchModerationTasks(): Promise<ModerationTask[]> {
  return [
    {
      id: 'mod-1',
      contentTitle: 'Quiz question update request',
      course: 'Digital Learning Design',
      submittedBy: 'Jeremy Park',
      status: 'review',
      assigned: 'Cassandra Lee'
    },
    {
      id: 'mod-2',
      contentTitle: 'Course resource flagged',
      course: 'Instructional Analytics',
      submittedBy: 'Nina Torres',
      status: 'flagged',
      assigned: 'Cassandra Lee'
    }
  ];
}

export async function fetchPlatformAnalytics(): Promise<PlatformAnalytics> {
  return {
    activeUsers: 9432,
    coursesPublished: 124,
    dailySessions: 2814,
    retentionRate: 87
  };
}

export async function fetchReportSummaries(): Promise<ReportSummary[]> {
  return [
    {
      id: 'report-1',
      title: 'Monthly engagement overview',
      category: 'Analytics',
      updatedAt: 'May 30, 2026',
      status: 'ready'
    },
    {
      id: 'report-2',
      title: 'User growth by region',
      category: 'Growth',
      updatedAt: 'May 28, 2026',
      status: 'scheduled'
    }
  ];
}
