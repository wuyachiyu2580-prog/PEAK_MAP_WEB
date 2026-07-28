'use client';

import { useCallback, useEffect, useState } from 'react';
import { Edit2, FileJson, Image as ImageIcon, Loader2, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Map, ModVersion } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { useTranslation } from '@/contexts/LanguageContext';

export function UserMapManager() {
  const { user, accessToken } = useAuth();
  const { t } = useTranslation();
  const [maps, setMaps] = useState<Map[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [editing, setEditing] = useState<Map | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [modVersions, setModVersions] = useState<ModVersion[]>([]);
  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const [modVersion, setModVersion] = useState('');
  const [description, setDescription] = useState('');
  const [jsonFile, setJsonFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const loadMaps = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase.from('maps').select('*').eq('owner_id', user.id).order('created_at', { ascending: false });
    if (error) {
      setSetupRequired(error.code === 'PGRST204' || error.code === 'PGRST205' || /owner_id|column/i.test(error.message || ''));
    } else {
      setSetupRequired(false);
    }
    if (error) toast.error(t('account.loadMapsFailed'));
    setMaps(data || []);
    setLoading(false);
  }, [t, user]);

  const loadModVersions = useCallback(async () => {
    const { data, error } = await supabase
      .from('mod_versions')
      .select('id, version_name, created_at')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Failed to load MOD versions:', error);
      return;
    }
    setModVersions(data || []);
  }, []);

  useEffect(() => {
    loadMaps();
    loadModVersions();
  }, [loadMaps, loadModVersions, user?.id]);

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
    if (!editing || !accessToken || saving) return;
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
      if (!response.ok) {
        if (response.status === 404) setEditing(null);
        await loadMaps();
        throw new Error(result.error || t('account.updateFailed'));
      }
      toast.success(t('account.updateSuccess'));
      setEditing(null);
      await loadMaps();
    } catch (error: any) {
      toast.error(error.message || t('account.updateFailed'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (map: Map) => {
    if (!accessToken || deletingId || !window.confirm(t('account.deleteConfirm', { name: map.name }))) return;
    setDeletingId(map.id);
    try {
      const response = await fetch(`/api/maps/${map.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const result = await response.json();
      if (!response.ok) {
        await loadMaps();
        throw new Error(result.error || t('account.deleteFailed'));
      }
      toast.success(t('account.deleteSuccess'));
      await loadMaps();
    } catch (error: any) {
      toast.error(error.message || t('account.deleteFailed'));
    } finally {
      setDeletingId(null);
    }
  };

  const selectableModVersions = editing?.mod_version && !modVersions.some((version) => version.version_name === editing.mod_version)
    ? [{ id: 'current-map-version', version_name: editing.mod_version, created_at: editing.created_at }, ...modVersions]
    : modVersions;

  if (loading) return <div className="text-zinc-400 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />{t('account.loading')}</div>;
  if (setupRequired) return <div className="border border-amber-900/60 rounded-lg p-6 text-amber-300">{t('account.migrationRequired')}</div>;
  if (maps.length === 0) return <div className="border border-dashed border-zinc-700 rounded-lg p-10 text-center text-zinc-500">{t('account.noMaps')}</div>;

  return (
    <>
      <div className="border border-zinc-800 rounded-xl overflow-hidden">
        {maps.map((map) => (
          <div key={map.id} className="flex items-center justify-between gap-4 p-4 border-b last:border-b-0 border-zinc-800 bg-zinc-900/60">
            <div className="min-w-0">
              <p className="font-medium text-zinc-100 truncate">{map.name}</p>
              <p className="text-sm text-zinc-500 mt-1">{map.mod_version} · {t('account.likesCount', { count: map.likes || 0 })} · {map.downloads || 0} {t('mapCard.downloads')}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Button size="sm" variant="ghost" onClick={() => openEditor(map)} title={t('account.manageMap')} className="text-zinc-400 hover:text-zinc-100"><Edit2 className="w-4 h-4" /></Button>
              <Button size="sm" variant="ghost" onClick={() => remove(map)} disabled={deletingId === map.id} title={t('common.delete')} className="text-red-400 hover:text-red-300">
                {deletingId === map.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-[600px] bg-zinc-900 border-zinc-800 text-zinc-100">
          <DialogHeader><DialogTitle>{t('account.manageMap')}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label htmlFor="user-map-name">{t('account.mapName')}</Label><Input id="user-map-name" value={name} onChange={(e) => setName(e.target.value)} className="bg-zinc-800 border-zinc-700" required /></div>
              <div className="space-y-2"><Label htmlFor="user-map-author">{t('account.author')}</Label><Input id="user-map-author" value={author} onChange={(e) => setAuthor(e.target.value)} className="bg-zinc-800 border-zinc-700" required /></div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-map-version">{t('account.modVersion')}</Label>
              {selectableModVersions.length > 0 ? (
                <Select value={modVersion} onValueChange={setModVersion}>
                  <SelectTrigger id="user-map-version" className="bg-zinc-800 border-zinc-700 text-zinc-100">
                    <SelectValue placeholder={t('upload.modVersionPlaceholder')} />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700 text-zinc-100">
                    {selectableModVersions.map((version) => (
                      <SelectItem key={version.id} value={version.version_name} className="hover:bg-zinc-700 focus:bg-zinc-700">
                        {version.version_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input id="user-map-version" value={modVersion} onChange={(e) => setModVersion(e.target.value)} className="bg-zinc-800 border-zinc-700" required />
              )}
            </div>
            <div className="space-y-2"><Label htmlFor="user-map-description">{t('account.description')}</Label><Textarea id="user-map-description" value={description} onChange={(e) => setDescription(e.target.value)} className="bg-zinc-800 border-zinc-700 min-h-[90px]" /></div>
            <div className="grid grid-cols-2 gap-4">
              <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer"><FileJson className="w-4 h-4 text-zinc-500" /><span className="truncate">{jsonFile?.name || t('account.replaceJson')}</span><input type="file" accept=".json,application/json" className="hidden" onChange={(e) => setJsonFile(e.target.files?.[0] || null)} /></label>
              <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer"><ImageIcon className="w-4 h-4 text-zinc-500" /><span className="truncate">{imageFile?.name || t('account.replaceImage')}</span><input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={(e) => { setImageFile(e.target.files?.[0] || null); setRemoveImage(false); }} /></label>
            </div>
            <label className="flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />{t('account.removeCover')}</label>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setEditing(null)} className="border-zinc-700 text-zinc-300">{t('common.cancel')}</Button><Button type="submit" disabled={saving} className="bg-emerald-600 hover:bg-emerald-500">{saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}{t('common.save')}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
