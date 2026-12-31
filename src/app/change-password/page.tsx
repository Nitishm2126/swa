import { redirect } from 'next/navigation';
import { ChangePasswordForm } from '@/components/change-password-form';
import { ROLE_HOME } from '@/lib/constants';
import { getActiveSession } from '@/lib/auth/session';

export default async function ChangePasswordPage() {
  const session = await getActiveSession();
  if (!session) {
    redirect('/login');
  }
  if (!session.profile.must_change_password) {
    redirect(ROLE_HOME[session.profile.role]);
  }

  return <ChangePasswordForm username={session.profile.username} />;
}
