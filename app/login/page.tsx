import Link from 'next/link';
import { AuthShell } from '@/components/auth-shell';
import { LoginForm } from '@/features/auth/login-form';

export const metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      description="Sign in to access your student, instructor, or administrator workspace."
      footer={
        <>
          New to Saint Francis LMS?{' '}
          <Link href="/register" className="fw-semibold text-primary text-decoration-none">
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
