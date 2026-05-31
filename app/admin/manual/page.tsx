'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { FileUp, Loader2, ExternalLink, Trash2, FileCode2, Download } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useSiteConfig } from '@/contexts/SiteConfigContext';
import { useAuth } from '@/contexts/AuthContext';
import { AdminLayout } from '@/components/AdminLayout';

const MAX_SIZE_MB = 30;

export default function ManualUploadPage() {
  const { token } = useAuth();
  const { refreshConfig } = useSiteConfig();
  const [currentUrl, setCurrentUrl] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchUrl = async () => {
    setLoading(true);
    try {
      const { data } = await supabase
        .from('site_config')
        .select('value')
        .eq('key', 'peak_manual_url')
        .maybeSingle();
      const raw = data?.value || '';
      // 旧默认值（指向项目内在线手册）不能作为离线下载文件，视同未上传
      setCurrentUrl(raw === '/peak-docs/index.html' ? '' : raw);
    } catch (err) {
      console.error('Failed to fetch peak_manual_url:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUrl();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] || null;
    if (!f) {
      setFile(null);
      return;
    }
    const lower = f.name.toLowerCase();
    if (!lower.endsWith('.html') && !lower.endsWith('.htm')) {
      toast.error('请选择 .html 或 .htm 文件');
      e.target.value = '';
      return;
    }
    if (f.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`文件不能超过 ${MAX_SIZE_MB}MB`);
      e.target.value = '';
      return;
    }
    setFile(f);
  };

  const handleUpload = async () => {
    if (!file) {
      toast.error('请选择 HTML 文件');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin/upload-manual', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '上传失败');
      }

      toast.success('离线手册已发布');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      await fetchUrl();
      await refreshConfig();
    } catch (err: any) {
      console.error('Upload manual error:', err);
      toast.error(err.message || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handleClear = async () => {
    if (!confirm('确定下架当前离线手册？下架后首页将不再显示「下载离线版」按钮。')) return;
    setClearing(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          key: 'peak_manual_url',
          value: '',
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || '操作失败');
      }
      toast.success('已下架离线手册');
      await fetchUrl();
      await refreshConfig();
    } catch (err: any) {
      toast.error(err.message || '操作失败');
    } finally {
      setClearing(false);
    }
  };

  const hasUploaded = !!currentUrl;

  return (
    <AdminLayout>
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-zinc-100 flex items-center gap-2">
          <FileCode2 className="w-5 h-5 text-emerald-500" />
          离线下载手册
        </h2>
        <p className="text-sm text-zinc-500 mt-1">
          上传完整单文件 HTML 手册，访客可在首页通过「下载离线版」按钮保存到本地离线查看。在线手册（<code className="text-emerald-400">/docs</code>）的内容由部署的 <code className="text-zinc-400">public/peak-docs/</code> 决定，需更新请通过重新部署。
        </p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
        {/* 当前文件 */}
        <div className="space-y-2">
          <Label className="text-zinc-300 font-medium">当前离线手册</Label>
          {loading ? (
            <div className="flex items-center gap-2 text-zinc-500 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" /> 加载中...
            </div>
          ) : hasUploaded ? (
            <div className="flex items-center gap-2 flex-wrap">
              <code className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 rounded text-sm text-emerald-400 font-mono break-all max-w-full">
                {currentUrl}
              </code>
              <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                已发布
              </span>
              <a
                href={currentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-emerald-400"
              >
                <ExternalLink className="w-3.5 h-3.5" /> 预览
              </a>
              <a
                href={currentUrl}
                download
                className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-emerald-400"
              >
                <Download className="w-3.5 h-3.5" /> 测试下载
              </a>
            </div>
          ) : (
            <div className="text-sm text-zinc-500 italic">
              尚未上传离线手册，首页不会显示「下载离线版」按钮。
            </div>
          )}
        </div>

        <div className="border-t border-zinc-800" />

        {/* 上传新文件 */}
        <div className="space-y-3">
          <Label className="text-zinc-300 font-medium">
            {hasUploaded ? '替换离线手册' : '上传离线手册'}
          </Label>
          <p className="text-xs text-zinc-500">
            支持 .html / .htm，最大 {MAX_SIZE_MB}MB。建议上传完整单文件版（带内联 CSS/JS 与全部数据），用户下载后双击即可打开离线查看。上传后立即生效。
          </p>
          <Input
            ref={fileInputRef}
            type="file"
            accept=".html,.htm,text/html"
            onChange={handleFileChange}
            className="bg-zinc-800 border-zinc-700 text-zinc-100 file:text-zinc-300"
          />
          {file && (
            <div className="text-sm text-zinc-400 bg-zinc-800/50 border border-zinc-800 rounded px-3 py-2">
              已选择：<span className="text-zinc-200">{file.name}</span>{' '}
              <span className="text-zinc-500">
                ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </span>
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex flex-wrap gap-3 pt-2">
          <Button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <FileUp className="w-4 h-4 mr-2" />
            )}
            {uploading ? '上传中...' : hasUploaded ? '替换并发布' : '上传并发布'}
          </Button>

          {hasUploaded && (
            <Button
              onClick={handleClear}
              disabled={clearing}
              variant="outline"
              className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
            >
              {clearing ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              下架离线手册
            </Button>
          )}
        </div>
      </div>

      <div className="mt-6 p-4 bg-zinc-900/40 border border-zinc-800 rounded-xl text-xs text-zinc-500 space-y-1">
        <p>· 文件存储在 R2 的 <code className="text-zinc-400">manuals/</code> 目录，文件名采用时间戳+随机串避免缓存冲突。</p>
        <p>· 旧版本文件不会自动清除，如需清理可在 R2 控制台手动处理。</p>
        <p>· 在线手册（<code className="text-zinc-400">/docs</code>）的内容请直接修改 <code className="text-zinc-400">public/peak-docs/</code> 并重新部署。</p>
      </div>
    </AdminLayout>
  );
}
