import type { ReactNode } from 'react';
import { DashboardLayout } from '@/features/dashboard/dashboard-layout';

export default function InstructorRouteLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout>{children}</DashboardLayout>;
}
