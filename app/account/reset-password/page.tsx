'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, KeyRound, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';

export default function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const { t } = useTranslation();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 6) {
      setError(t('account.passwordMinLength'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('account.passwordMismatch'));
      return;
    }

    setLoading(true);
    const result = await updatePassword(password);
    setLoading(false);
    if (!result.success) {
      setError(result.error || t('account.passwordUpdateFailed'));
      return;
    }
    setPassword('');
    setConfirmPassword('');
    setMessage(t('account.passwordUpdated'));
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 py-10 text-zinc-100">
      <div className="w-full max-w-md">
        <Link href="/account" className="mb-8 inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-100">
          <ArrowLeft className="h-4 w-4" /> {t('account.backToSignIn')}
        </Link>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6 sm:p-8">
          <div className="mb-2 flex items-center gap-3">
            <KeyRound className="h-7 w-7 text-emerald-400" />
            <h1 className="text-2xl font-bold">{t('account.resetPassword')}</h1>
          </div>
          <p className="mb-6 text-sm text-zinc-400">{t('account.resetPasswordHint')}</p>
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="reset-password">{t('account.newPassword')}</Label>
              <Input
                id="reset-password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={6}
                className="bg-zinc-800 border-zinc-700"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reset-password-confirm">{t('account.confirmPassword')}</Label>
              <Input
                id="reset-password-confirm"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={6}
                className="bg-zinc-800 border-zinc-700"
                required
              />
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            {message && <p className="text-sm text-emerald-400">{message}</p>}
            <Button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-500">
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t('account.updatePassword')}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
