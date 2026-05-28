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
      className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 gap-1.5"
      title={locale === 'zh' ? 'Switch to English' : '切换到中文'}
    >
      <Languages className="w-4 h-4" />
      <span className="text-xs font-medium">
        {locale === 'zh' ? 'EN' : '中'}
      </span>
    </Button>
  );
}
