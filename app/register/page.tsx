import Link from 'next/link';
import { AuthShell } from '@/components/auth-shell';
import { RegisterForm } from '@/features/auth/register-form';

export const metadata = { title: 'Create account' };

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      description="Register as a student or instructor to access courses, assessments, and progress tracking."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="fw-semibold text-primary text-decoration-none">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
