'use client';

import { useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useTranslation } from '@/contexts/LanguageContext';

// 在线手册始终走部署的碎片版；管理员上传的完整 HTML 走「离线下载」入口
const ONLINE_MANUAL_URL = '/peak-docs/index.html';

export default function DocsPage() {
  const { t } = useTranslation();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.location.replace(ONLINE_MANUAL_URL);
    }
  }, []);

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <div className="text-center space-y-4">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-500 mx-auto" />
        <p className="text-zinc-400 text-sm">{t('docs.loading')}</p>
        <p className="text-zinc-500 text-xs">
          {t('docs.fallback')}{' '}
          <a
            href={ONLINE_MANUAL_URL}
            className="text-emerald-400 hover:text-emerald-300 underline"
          >
            {t('docs.fallbackLink')}
          </a>
        </p>
      </div>
    </div>
  );
}
