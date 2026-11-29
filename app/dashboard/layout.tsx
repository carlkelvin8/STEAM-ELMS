import type { ReactNode } from 'react';
import { DashboardLayout } from '@/features/dashboard/dashboard-layout';

export default function DashboardRouteLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
