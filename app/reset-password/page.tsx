import Link from 'next/link';
import { AuthShell } from '@/components/auth-shell';
import { ResetPasswordForm } from '@/features/auth/reset-password-form';

export const metadata = { title: 'Reset password' };

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      description="Enter your email and we'll send a password reset link to get you back into the LMS."
      footer={
        <>
          Remembered it?{' '}
          <Link href="/login" className="fw-semibold text-primary text-decoration-none">
            Back to sign in
          </Link>
        </>
      }
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
