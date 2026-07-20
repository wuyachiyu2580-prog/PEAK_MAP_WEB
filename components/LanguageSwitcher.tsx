'use client';

import { useTranslation } from '@/contexts/LanguageContext';
import type { Locale } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Languages } from 'lucide-react';

export function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation();

  const toggleLocale = () => {
    const next: Locale = locale === 'zh' ? 'en' : 'zh';
    setLocale(next);
  };

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={toggleLocale}
      className="shrink-0 px-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 gap-1.5 2xl:px-3"
      aria-label={locale === 'zh' ? 'Switch to English' : 'Switch to Chinese'}
      title={locale === 'zh' ? 'Switch to English' : '切换到中文'}
    >
      <Languages className="w-4 h-4" />
      <span className="hidden text-xs font-medium 2xl:inline">
        {locale === 'zh' ? 'EN' : '中'}
      </span>
    </Button>
  );
}
