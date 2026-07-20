'use client';

import { useEffect, useState } from 'react';
import { Edit2, FileJson, Image as ImageIcon, Loader2, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Map } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

export function UserMapManager() {
  const { user, accessToken } = useAuth();
  const [maps, setMaps] = useState<Map[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [editing, setEditing] = useState<Map | null>(null);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const [modVersion, setModVersion] = useState('');
  const [description, setDescription] = useState('');
  const [jsonFile, setJsonFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const loadMaps = async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase.from('maps').select('*').eq('owner_id', user.id).order('created_at', { ascending: false });
    if (error) {
      setSetupRequired(error.code === 'PGRST204' || error.code === 'PGRST205' || /owner_id|column/i.test(error.message || ''));
    } else {
      setSetupRequired(false);
    }
    if (error) toast.error('加载我的地图失败');
    setMaps(data || []);
    setLoading(false);
  };

  useEffect(() => { loadMaps(); }, [user?.id]);

  const openEditor = (map: Map) => {
    setEditing(map);
    setName(map.name);
    setAuthor(map.author);
    setModVersion(map.mod_version);
    setDescription(map.description || '');
    setJsonFile(null);
    setImageFile(null);
    setRemoveImage(false);
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || !accessToken) return;
    setSaving(true);
    const formData = new FormData();
    formData.append('name', name);
    formData.append('author', author);
    formData.append('mod_version', modVersion);
    formData.append('description', description);
    if (jsonFile) formData.append('json_file', jsonFile);
    if (imageFile) formData.append('image_file', imageFile);
    formData.append('remove_image', String(removeImage));

    try {
      const response = await fetch(`/api/maps/${editing.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || '更新失败');
      toast.success('地图已更新');
      setEditing(null);
      await loadMaps();
    } catch (error: any) {
      toast.error(error.message || '更新失败');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (map: Map) => {
    if (!accessToken || !window.confirm(`确定删除“${map.name}”？`)) return;
    const response = await fetch(`/api/maps/${map.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const result = await response.json();
    if (!response.ok) {
      toast.error(result.error || '删除失败');
      return;
    }
    toast.success('地图已删除');
    await loadMaps();
  };

  if (loading) return <div className="text-zinc-400 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />加载中...</div>;
  if (setupRequired) return <div className="border border-amber-900/60 rounded-lg p-6 text-amber-300">账号地图管理需要管理员先执行数据库迁移。</div>;
  if (maps.length === 0) return <div className="border border-dashed border-zinc-700 rounded-lg p-10 text-center text-zinc-500">你还没有使用账号上传地图。返回首页即可继续上传。</div>;

  return (
    <>
      <div className="border border-zinc-800 rounded-xl overflow-hidden">
        {maps.map((map) => (
          <div key={map.id} className="flex items-center justify-between gap-4 p-4 border-b last:border-b-0 border-zinc-800 bg-zinc-900/60">
            <div className="min-w-0">
              <p className="font-medium text-zinc-100 truncate">{map.name}</p>
              <p className="text-sm text-zinc-500 mt-1">{map.mod_version} · {map.likes || 0} 个赞 · {map.downloads || 0} 次下载</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button size="sm" variant="ghost" onClick={() => openEditor(map)} title="编辑地图" className="text-zinc-400 hover:text-zinc-100"><Edit2 className="w-4 h-4" /></Button>
              <Button size="sm" variant="ghost" onClick={() => remove(map)} title="删除地图" className="text-red-400 hover:text-red-300"><Trash2 className="w-4 h-4" /></Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-[600px] bg-zinc-900 border-zinc-800 text-zinc-100">
          <DialogHeader><DialogTitle>管理地图</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label htmlFor="user-map-name">地图名称</Label><Input id="user-map-name" value={name} onChange={(e) => setName(e.target.value)} className="bg-zinc-800 border-zinc-700" required /></div>
              <div className="space-y-2"><Label htmlFor="user-map-author">作者</Label><Input id="user-map-author" value={author} onChange={(e) => setAuthor(e.target.value)} className="bg-zinc-800 border-zinc-700" required /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="user-map-version">MOD 版本</Label><Input id="user-map-version" value={modVersion} onChange={(e) => setModVersion(e.target.value)} className="bg-zinc-800 border-zinc-700" required /></div>
            <div className="space-y-2"><Label htmlFor="user-map-description">介绍</Label><Textarea id="user-map-description" value={description} onChange={(e) => setDescription(e.target.value)} className="bg-zinc-800 border-zinc-700 min-h-[90px]" /></div>
            <div className="grid grid-cols-2 gap-4">
              <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer"><FileJson className="w-4 h-4 text-zinc-500" /><span className="truncate">{jsonFile?.name || '替换 JSON'}</span><input type="file" accept=".json,application/json" className="hidden" onChange={(e) => setJsonFile(e.target.files?.[0] || null)} /></label>
              <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer"><ImageIcon className="w-4 h-4 text-zinc-500" /><span className="truncate">{imageFile?.name || '替换图片'}</span><input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={(e) => { setImageFile(e.target.files?.[0] || null); setRemoveImage(false); }} /></label>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />移除当前封面</label>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setEditing(null)} className="border-zinc-700 text-zinc-300">取消</Button><Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-500">{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}保存</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
