'use client';

import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Megaphone } from 'lucide-react';
import { useSiteConfig } from '@/contexts/SiteConfigContext';

const STORAGE_KEY = 'seenAnnouncementVersion';

/**
 * 更新公告弹窗
 * 逻辑：
 *  - 仅当 announcement_enabled === 'true'、有内容、有 version 时才考虑显示
 *  - localStorage 没存过版本（新用户）→ 显示
 *  - 存过的版本与当前 version 不一致（公告更新过）→ 显示
 *  - 一致 → 不显示
 *  - 关闭时把当前 version 写入 localStorage
 */
export function AnnouncementModal() {
  const { config, isLoading } = useSiteConfig();
  const [open, setOpen] = useState(false);

  const enabled = config.announcement_enabled === 'true';
  const title = config.announcement_title || '更新公告';
  const content = config.announcement_content || '';
  const version = config.announcement_version || '';

  useEffect(() => {
    if (isLoading) return;
    if (!enabled || !content.trim() || !version) {
      setOpen(false);
      return;
    }

    try {
      const seen = localStorage.getItem(STORAGE_KEY);
      if (seen !== version) {
        setOpen(true);
      }
    } catch {
      // localStorage 不可用时（隐私模式）保守地不弹
    }
  }, [isLoading, enabled, content, version]);

  const handleClose = () => {
    try {
      if (version) {
        localStorage.setItem(STORAGE_KEY, version);
      }
    } catch {
      // 忽略
    }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? handleClose() : setOpen(true))}>
      <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-zinc-100">
            <Megaphone className="w-5 h-5 text-emerald-500" />
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">站点更新公告</DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words text-sm text-zinc-300 leading-relaxed py-2">
          {content}
        </div>

        <DialogFooter>
          <Button
            onClick={handleClose}
            className="bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            知道了
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
