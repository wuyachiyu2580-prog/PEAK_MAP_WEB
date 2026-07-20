'use client';

import { FormEvent, useEffect, useState } from 'react';
import { KeyRound, Loader2, Save, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { toast } from 'sonner';

export function AccountSettings() {
  const { user, updateNickname, updatePassword } = useAuth();
  const { t } = useTranslation();
  const [nickname, setNickname] = useState('');
  const [savingNickname, setSavingNickname] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    setNickname(user?.user_metadata?.nickname || '');
  }, [user?.id, user?.user_metadata?.nickname]);

  const saveNickname = async (event: FormEvent) => {
    event.preventDefault();
    const value = nickname.trim();
    if (!value) {
      toast.error(t('account.nicknameRequired'));
      return;
    }

    setSavingNickname(true);
    const result = await updateNickname(value);
    setSavingNickname(false);
    if (!result.success) {
      toast.error(result.error || t('account.nicknameUpdateFailed'));
      return;
    }
    toast.success(t('account.nicknameUpdated'));
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      toast.error(t('account.passwordMinLength'));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t('account.passwordMismatch'));
      return;
    }

    setSavingPassword(true);
    const result = await updatePassword(newPassword);
    setSavingPassword(false);
    if (!result.success) {
      toast.error(result.error || t('account.passwordUpdateFailed'));
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    toast.success(t('account.passwordUpdated'));
  };

  return (
    <section className="mb-8 grid gap-6 lg:grid-cols-2">
      <form onSubmit={saveNickname} className="border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <UserCircle className="h-5 w-5 text-emerald-400" />
          <h2 className="text-lg font-semibold">{t('account.profile')}</h2>
        </div>
        <div className="space-y-2">
          <Label htmlFor="account-nickname">{t('account.nickname')}</Label>
          <Input
            id="account-nickname"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
            placeholder={t('account.nicknamePlaceholder')}
            maxLength={40}
            className="bg-zinc-800 border-zinc-700"
            required
          />
        </div>
        <Button type="submit" disabled={savingNickname} className="mt-5 bg-emerald-600 hover:bg-emerald-500">
          {savingNickname ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
          {t('account.saveNickname')}
        </Button>
      </form>

      <form onSubmit={savePassword} className="border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
        <div className="mb-5 flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-emerald-400" />
          <h2 className="text-lg font-semibold">{t('account.security')}</h2>
        </div>
        <div className="space-y-2">
          <Label htmlFor="new-password">{t('account.newPassword')}</Label>
          <Input
            id="new-password"
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            minLength={6}
            className="bg-zinc-800 border-zinc-700"
            required
          />
        </div>
        <div className="mt-4 space-y-2">
          <Label htmlFor="confirm-password">{t('account.confirmPassword')}</Label>
          <Input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            minLength={6}
            className="bg-zinc-800 border-zinc-700"
            required
          />
        </div>
        <Button type="submit" disabled={savingPassword} className="mt-5 bg-emerald-600 hover:bg-emerald-500">
          {savingPassword ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
          {t('account.updatePassword')}
        </Button>
      </form>
    </section>
  );
}
