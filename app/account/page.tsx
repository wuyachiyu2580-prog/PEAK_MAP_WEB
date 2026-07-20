'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, LockKeyhole, Mail, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { UserMapManager } from '@/components/UserMapManager';
import { AccountSettings } from '@/components/AccountSettings';
import { useTranslation } from '@/contexts/LanguageContext';

export default function AccountPage() {
  const { user, authLoading, signIn, signUp, requestPasswordReset, signOut } = useAuth();
  const { t } = useTranslation();
  const [registering, setRegistering] = useState(false);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (!forgotPassword && password.length < 6) {
      setError(t('account.passwordMinLength'));
      return;
    }

    setLoading(true);
    const result = forgotPassword
      ? await requestPasswordReset(email, `${window.location.origin}/account/reset-password`)
      : registering
        ? await signUp(email, password)
        : await signIn(email, password);
    setLoading(false);
    if (!result.success) {
      setError(result.error || t('account.operationFailed'));
      return;
    }
    if (forgotPassword) {
      setMessage(t('account.resetEmailSent'));
    } else if (registering) {
      setMessage(t('account.signUpSuccess'));
    }
  };

  if (authLoading) {
    return <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">{t('account.loading')}</div>;
  }

  if (user) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between gap-4 mb-10">
            <Link href="/" className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-100">
              <ArrowLeft className="w-4 h-4" /> {t('account.backToGallery')}
            </Link>
            <Button variant="outline" onClick={() => signOut()} className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
              {t('account.signOut')}
            </Button>
          </div>
          <div className="mb-8">
            <p className="text-sm text-emerald-400 mb-2">{t('account.loggedIn')}</p>
            <h1 className="text-3xl font-bold">{t('account.myMaps')}</h1>
            <p className="text-zinc-400 mt-2">{user.email}</p>
          </div>
          <AccountSettings />
          <UserMapManager />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-100 mb-8">
          <ArrowLeft className="w-4 h-4" /> {t('account.backToGallery')}
        </Link>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-2">
            <UserCircle className="w-7 h-7 text-emerald-400" />
            <h1 className="text-2xl font-bold">
              {forgotPassword ? t('account.forgotPassword') : registering ? t('account.registerAccount') : t('account.loginTitle')}
            </h1>
          </div>
          <p className="text-zinc-400 text-sm mb-6">{forgotPassword ? t('account.forgotPasswordHint') : t('account.accountHint')}</p>
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="account-email">{t('account.email')}</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <Input id="account-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 bg-zinc-800 border-zinc-700" required />
              </div>
            </div>
            {!forgotPassword && (
              <div className="space-y-2">
                <Label htmlFor="account-password">{t('account.password')}</Label>
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                  <Input id="account-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 bg-zinc-800 border-zinc-700" minLength={6} required />
                </div>
              </div>
            )}
            {error && <p className="text-sm text-red-400">{error}</p>}
            {message && <p className="text-sm text-emerald-400">{message}</p>}
            <Button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-500">
              {loading ? t('account.processing') : forgotPassword ? t('account.sendResetEmail') : registering ? t('account.signUp') : t('account.signIn')}
            </Button>
          </form>
          {forgotPassword ? (
            <button type="button" onClick={() => { setForgotPassword(false); setError(''); setMessage(''); }} className="mt-5 w-full text-sm text-zinc-400 hover:text-zinc-100">
              {t('account.backToSignIn')}
            </button>
          ) : (
            <>
              <button type="button" onClick={() => { setRegistering(!registering); setError(''); setMessage(''); }} className="mt-5 w-full text-sm text-zinc-400 hover:text-zinc-100">
                {registering ? t('account.switchToSignIn') : t('account.switchToSignUp')}
              </button>
              {!registering && (
                <button type="button" onClick={() => { setForgotPassword(true); setError(''); setMessage(''); }} className="mt-3 w-full text-sm text-zinc-500 hover:text-zinc-200">
                  {t('account.forgotPassword')}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
