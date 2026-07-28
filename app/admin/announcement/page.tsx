'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Save,
  Loader2,
  Megaphone,
  Eye,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useSiteConfig } from '@/contexts/SiteConfigContext';
import { useAuth } from '@/contexts/AuthContext';
import { AdminLayout } from '@/components/AdminLayout';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const KEYS = [
  'announcement_enabled',
  'announcement_title',
  'announcement_content',
  'announcement_version',
] as const;

type AnnouncementState = {
  enabled: boolean;
  title: string;
  content: string;
  version: string; // 当前已发布的版本（来自 DB）
};

export default function AnnouncementPage() {
  const { token } = useAuth();
  const { refreshConfig } = useSiteConfig();
  const [state, setState] = useState<AnnouncementState>({
    enabled: false,
    title: '更新公告',
    content: '',
    version: '',
  });
  const [editEnabled, setEditEnabled] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const fetchConfig = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('site_config')
        .select('key, value')
        .in('key', KEYS as unknown as string[]);
      if (error) throw error;

      const map: Record<string, string> = {};
      (data || []).forEach((row: { key: string; value: string }) => {
        map[row.key] = row.value;
      });

      const next: AnnouncementState = {
        enabled: map.announcement_enabled === 'true',
        title: map.announcement_title || '更新公告',
        content: map.announcement_content || '',
        version: map.announcement_version || '',
      };
      setState(next);
      setEditEnabled(next.enabled);
      setEditTitle(next.title);
      setEditContent(next.content);
    } catch (err) {
      console.error('Failed to fetch announcement config:', err);
      toast.error('加载公告配置失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const dirty =
    editEnabled !== state.enabled ||
    editTitle !== state.title ||
    editContent !== state.content;

  const contentChanged = editContent !== state.content;
  const titleChanged = editTitle !== state.title;

  // 内容或标题发生变化时，发布会推一个新 version；仅切换 enabled 不会更新 version
  const willBumpVersion = contentChanged || titleChanged;

  const handleSave = async () => {
    if (editEnabled && !editContent.trim()) {
      toast.error('启用公告时正文不能为空');
      return;
    }

    setSaving(true);
    try {
      const settings: { key: string; value: string }[] = [
        { key: 'announcement_enabled', value: editEnabled ? 'true' : 'false' },
        { key: 'announcement_title', value: editTitle.trim() || '更新公告' },
        { key: 'announcement_content', value: editContent },
      ];

      // 内容/标题变更时，更新版本号（用 ISO 时间戳，简单可读）
      if (willBumpVersion) {
        settings.push({
          key: 'announcement_version',
          value: new Date().toISOString(),
        });
      }

      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ settings }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '保存失败');
      }

      toast.success(
        willBumpVersion
          ? '公告已更新（新版本将向所有用户重新弹出）'
          : '公告已保存'
      );
      await refreshConfig();
      await fetchConfig();
    } catch (err: any) {
      console.error('Save announcement error:', err);
      toast.error(err.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleResetForm = () => {
    setEditEnabled(state.enabled);
    setEditTitle(state.title);
    setEditContent(state.content);
  };

  const handleClearVersion = async () => {
    if (
      !confirm(
        '清空公告版本号会让所有用户（包括已经看过的）下次访问时再次弹出。确定继续？'
      )
    )
      return;

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          key: 'announcement_version',
          value: new Date().toISOString(),
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '操作失败');
      }
      toast.success('已强制刷新版本，所有用户将重新弹出');
      await refreshConfig();
      await fetchConfig();
    } catch (err: any) {
      toast.error(err.message || '操作失败');
    }
  };

  return (
    <AdminLayout>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-semibold text-zinc-100 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-emerald-500" />
            更新公告
          </h2>
          <p className="text-sm text-zinc-500 mt-1">
            启用后，公告会对新用户与&quot;上次看到的版本不一致&quot;的老用户弹出一次。修改正文/标题保存时会自动更新版本号。
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setPreviewOpen(true)}
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            disabled={!editContent.trim()}
          >
            <Eye className="w-4 h-4 mr-2" /> 预览
          </Button>
          <Button
            onClick={fetchConfig}
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            <RefreshCw className="w-4 h-4 mr-2" /> 刷新
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
          {/* 启用开关 */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label className="text-zinc-300 font-medium">启用公告弹窗</Label>
              <p className="text-xs text-zinc-500 mt-1">
                关闭后所有用户都不会再看到弹窗。
              </p>
            </div>
            <Switch checked={editEnabled} onCheckedChange={setEditEnabled} />
          </div>

          <div className="border-t border-zinc-800" />

          {/* 标题 */}
          <div className="space-y-2">
            <Label className="text-zinc-300 font-medium">公告标题</Label>
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              maxLength={50}
              placeholder="例如：v1.2 更新通知"
              className="bg-zinc-800 border-zinc-700 text-zinc-100"
            />
          </div>

          {/* 正文 */}
          <div className="space-y-2">
            <Label className="text-zinc-300 font-medium">公告正文</Label>
            <p className="text-xs text-zinc-500">
              纯文本格式，支持换行（按回车直接换行）。最多 2000 字。
            </p>
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              maxLength={2000}
              rows={10}
              placeholder={'这里填写公告内容...\n\n· 第一条\n· 第二条'}
              className="bg-zinc-800 border-zinc-700 text-zinc-100 font-mono text-sm"
            />
            <div className="text-xs text-zinc-500 text-right">
              {editContent.length} / 2000
            </div>
          </div>

          {/* 状态信息 */}
          <div className="bg-zinc-950/50 border border-zinc-800 rounded p-3 text-xs space-y-1">
            <p>
              <span className="text-zinc-500">当前版本号：</span>
              <code className="text-emerald-400 font-mono">
                {state.version || '（未发布）'}
              </code>
            </p>
            {dirty && (
              <p className="text-amber-400">
                · 未保存的修改{willBumpVersion ? '（保存时将更新版本号）' : ''}
              </p>
            )}
          </div>

          {/* 操作 */}
          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              onClick={handleSave}
              disabled={!dirty || saving}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              保存
            </Button>

            {dirty && (
              <Button
                onClick={handleResetForm}
                variant="outline"
                className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
              >
                取消修改
              </Button>
            )}

            {state.enabled && state.content.trim() && (
              <Button
                onClick={handleClearVersion}
                variant="outline"
                className="border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                强制对所有用户重新弹出
              </Button>
            )}
          </div>
        </div>
      )}

      {/* 预览弹窗 */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-zinc-100">
              <Megaphone className="w-5 h-5 text-emerald-500" />
              {editTitle || '更新公告'}
            </DialogTitle>
            <DialogDescription className="sr-only">公告预览</DialogDescription>
          </DialogHeader>
          <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words text-sm text-zinc-300 leading-relaxed py-2">
            {editContent || <span className="text-zinc-500">（无内容）</span>}
          </div>
          <DialogFooter>
            <Button
              onClick={() => setPreviewOpen(false)}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              关闭预览
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
