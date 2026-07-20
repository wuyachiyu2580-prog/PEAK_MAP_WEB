'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, LockKeyhole, Mail, UserCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { UserMapManager } from '@/components/UserMapManager';

export default function AccountPage() {
  const { user, authLoading, signIn, signUp, signOut } = useAuth();
  const [registering, setRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 6) {
      setError('密码至少需要 6 位');
      return;
    }

    setLoading(true);
    const result = registering
      ? await signUp(email, password)
      : await signIn(email, password);
    setLoading(false);
    if (!result.success) {
      setError(result.error || '操作失败，请稍后重试');
      return;
    }
    if (registering) {
      setMessage('注册成功。如果项目开启了邮箱验证，请先查收验证邮件。');
    }
  };

  if (authLoading) {
    return <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">加载中...</div>;
  }

  if (user) {
    return (
      <main className="min-h-screen bg-zinc-950 text-zinc-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex items-center justify-between gap-4 mb-10">
            <Link href="/" className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-100">
              <ArrowLeft className="w-4 h-4" /> 返回地图库
            </Link>
            <Button variant="outline" onClick={() => signOut()} className="border-zinc-700 text-zinc-300 hover:bg-zinc-800">
              退出登录
            </Button>
          </div>
          <div className="mb-8">
            <p className="text-sm text-emerald-400 mb-2">已登录</p>
            <h1 className="text-3xl font-bold">我的地图</h1>
            <p className="text-zinc-400 mt-2">{user.email}</p>
          </div>
          <UserMapManager />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="inline-flex items-center gap-2 text-zinc-400 hover:text-zinc-100 mb-8">
          <ArrowLeft className="w-4 h-4" /> 返回地图库
        </Link>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-2">
            <UserCircle className="w-7 h-7 text-emerald-400" />
            <h1 className="text-2xl font-bold">{registering ? '注册账号' : '账号登录'}</h1>
          </div>
          <p className="text-zinc-400 text-sm mb-6">账号用于管理你上传的地图，游客仍可直接上传。</p>
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="account-email">邮箱</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <Input id="account-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10 bg-zinc-800 border-zinc-700" required />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="account-password">密码</Label>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <Input id="account-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10 bg-zinc-800 border-zinc-700" minLength={6} required />
              </div>
            </div>
            {error && <p className="text-sm text-red-400">{error}</p>}
            {message && <p className="text-sm text-emerald-400">{message}</p>}
            <Button type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-500">
              {loading ? '处理中...' : registering ? '注册' : '登录'}
            </Button>
          </form>
          <button type="button" onClick={() => { setRegistering(!registering); setError(''); setMessage(''); }} className="w-full text-sm text-zinc-400 hover:text-zinc-100 mt-5">
            {registering ? '已有账号？返回登录' : '还没有账号？注册一个'}
          </button>
        </div>
      </div>
    </main>
  );
}
