'use client';

import { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import {
  Map,
  Lock,
  LogOut,
  Layers,
  Settings,
  Home,
  Loader2,
  FileCode2,
  Megaphone,
} from 'lucide-react';
import { toast } from 'sonner';
import { useState } from 'react';

interface AdminLayoutProps {
  children: ReactNode;
}

const navItems = [
  { href: '/admin', labelKey: 'admin.navMaps', icon: Map },
  { href: '/admin/mod-versions', labelKey: 'admin.navVersions', icon: Layers },
  { href: '/admin/manual', labelKey: 'admin.navManual', icon: FileCode2 },
  { href: '/admin/announcement', labelKey: 'admin.navAnnouncement', icon: Megaphone },
  { href: '/admin/settings', labelKey: 'admin.navSettings', icon: Settings },
];

export function AdminLayout({ children }: AdminLayoutProps) {
  const { isAuthenticated, isLoading, login, logout } = useAuth();
  const { t } = useTranslation();
  const pathname = usePathname();
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    const result = await login(password);
    if (result.success) {
      setPassword('');
    } else {
      toast.error(result.error || t('admin.loginFailed'));
    }
    setLoginLoading(false);
  };

  const handleLogout = () => {
    logout();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-4">
        <div className="w-full max-w-md">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 shadow-2xl">
            <div className="flex items-center justify-center w-16 h-16 bg-zinc-800 rounded-full mx-auto mb-6">
              <Lock className="w-8 h-8 text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold text-zinc-100 text-center mb-2">
              {t('admin.loginTitle')}
            </h1>
            <p className="text-zinc-500 text-center mb-8">
              {t('admin.loginHint')}
            </p>

            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('admin.passwordPlaceholder')}
                  className="bg-zinc-800 border-zinc-700 text-zinc-100"
                />
              </div>
              <Button
                type="submit"
                disabled={loginLoading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                {loginLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t('admin.login')}
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="sticky top-0 z-50 bg-zinc-900/80 backdrop-blur-lg border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <Map className="w-8 h-8 text-emerald-500" />
                <h1 className="text-2xl font-bold text-zinc-100">{t('admin.panel')}</h1>
              </div>

              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link key={item.href} href={item.href}>
                      <Button
                        variant={isActive ? 'default' : 'ghost'}
                        size="sm"
                        className={
                          isActive
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800'
                        }
                      >
                        <Icon className="w-4 h-4 mr-2" />
                        {t(item.labelKey)}
                      </Button>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="flex items-center gap-3">
              <Link href="/">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                >
                  <Home className="w-4 h-4 mr-2" />
                  {t('common.backToHome')}
                </Button>
              </Link>
              <LanguageSwitcher />
              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
              >
                <LogOut className="w-4 h-4 mr-2" />
                {t('admin.logout')}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
