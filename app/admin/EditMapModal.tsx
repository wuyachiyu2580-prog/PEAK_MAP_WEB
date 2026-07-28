'use client';

import { useCallback, useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Edit2, FileJson, Image as ImageIcon, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import type { AccountUser, Map, ModVersion } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';

interface EditMapModalProps {
  map: Map | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditMapModal({ map, open, onOpenChange, onSuccess }: EditMapModalProps) {
  const { token } = useAuth();
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const [modVersion, setModVersion] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [modVersions, setModVersions] = useState<ModVersion[]>([]);
  const [jsonFile, setJsonFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [ownerId, setOwnerId] = useState('unassigned');
  const [accountUsers, setAccountUsers] = useState<AccountUser[]>([]);
  const [accountsReady, setAccountsReady] = useState(false);

  const fetchModVersions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('mod_versions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setModVersions(data || []);
    } catch (err) {
      console.error('Failed to fetch mod versions:', err);
    }
  }, []);

  const fetchAccountUsers = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || t('account.loadAccountsFailed'));
      setAccountUsers(result.users || []);
      setAccountsReady(true);
    } catch (error) {
      console.error('Failed to fetch account users:', error);
      setAccountsReady(false);
      toast.error(t('account.loadAccountsFailed'));
    }
  }, [t, token]);

  useEffect(() => {
    if (map) {
      setName(map.name);
      setAuthor(map.author);
      setModVersion(map.mod_version);
      setDescription(map.description);
      setJsonFile(null);
      setImageFile(null);
      setRemoveImage(false);
      setOwnerId(map.owner_id || 'unassigned');
    }
  }, [map]);

  useEffect(() => {
    if (open) {
      fetchModVersions();
      fetchAccountUsers();
    }
  }, [fetchAccountUsers, fetchModVersions, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!map) return;

    if (!name || !author || !modVersion) {
      toast.error(t('admin.requiredFieldsEdit'));
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append('id', map.id);
      formData.append('name', name);
      formData.append('author', author);
      formData.append('mod_version', modVersion);
      formData.append('description', description);
      if (jsonFile) formData.append('json_file', jsonFile);
      if (imageFile) formData.append('image_file', imageFile);
      formData.append('remove_image', String(removeImage));
      if (accountsReady) {
        formData.append('owner_id', ownerId === 'unassigned' ? '' : ownerId);
      }

      const response = await fetch('/api/admin/maps', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || t('admin.updateFailed'));
      }

      toast.success(t('admin.updateSuccess'));
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      console.error('Update error:', err);
      toast.error(err.message || t('admin.updateFailedRetry'));
    } finally {
      setLoading(false);
    }
  };

  const selectableModVersions = map?.mod_version && !modVersions.some((version) => version.version_name === map.mod_version)
    ? [{ id: 'current-map-version', version_name: map.mod_version, created_at: map.created_at }, ...modVersions]
    : modVersions;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-zinc-900 border-zinc-800 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            <Edit2 className="w-5 h-5" />
            {t('admin.editMap')}
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            {t('admin.editMapHint')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="text-zinc-300">
                {t('admin.mapName')} <span className="text-red-400">*</span>
              </Label>
              <Input
                id="edit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-zinc-100"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-author" className="text-zinc-300">
                {t('admin.mapAuthor')} <span className="text-red-400">*</span>
              </Label>
              <Input
                id="edit-author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-zinc-100"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-modVersion" className="text-zinc-300">
              {t('admin.mapModVersion')} <span className="text-red-400">*</span>
            </Label>
            {selectableModVersions.length > 0 ? (
              <Select value={modVersion} onValueChange={setModVersion}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-100">
                  <SelectValue placeholder={t('upload.modVersionPlaceholder')} />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-zinc-100">
                  {selectableModVersions.map((v) => (
                    <SelectItem
                      key={v.id}
                      value={v.version_name}
                      className="hover:bg-zinc-700 focus:bg-zinc-700"
                    >
                      {v.version_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                id="edit-modVersion"
                value={modVersion}
                onChange={(e) => setModVersion(e.target.value)}
                className="bg-zinc-800 border-zinc-700 text-zinc-100"
                required
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description" className="text-zinc-300">
              {t('upload.description')}
            </Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-zinc-800 border-zinc-700 text-zinc-100 min-h-[100px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-owner" className="text-zinc-300">{t('account.accountOwner')}</Label>
            {accountsReady ? (
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger id="edit-owner" className="bg-zinc-800 border-zinc-700 text-zinc-100">
                  <SelectValue placeholder={t('account.selectAccount')} />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-zinc-100">
                  <SelectItem value="unassigned" className="hover:bg-zinc-700 focus:bg-zinc-700">
                    {t('account.unassignedAccount')}
                  </SelectItem>
                  {accountUsers.map((account) => (
                    <SelectItem key={account.id} value={account.id} className="hover:bg-zinc-700 focus:bg-zinc-700">
                      {account.email || account.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-sm text-zinc-500">{t('account.loadAccountsFailed')}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="flex items-center gap-2 px-3 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-300 cursor-pointer">
              <FileJson className="w-4 h-4 text-zinc-500" />
              <span className="truncate">{jsonFile?.name || t('account.replaceJson')}</span>
              <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => setJsonFile(e.target.files?.[0] || null)} />
            </label>
            <label className="flex items-center gap-2 px-3 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-300 cursor-pointer">
              <ImageIcon className="w-4 h-4 text-zinc-500" />
              <span className="truncate">{imageFile?.name || t('account.replaceImage')}</span>
              <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" className="hidden" onChange={(e) => { setImageFile(e.target.files?.[0] || null); setRemoveImage(false); }} />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-zinc-400">
            <input type="checkbox" checked={removeImage} onChange={(e) => setRemoveImage(e.target.checked)} />
            {t('account.removeCover')}
          </label>

          <DialogFooter className="mt-6 gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="bg-transparent border-zinc-700 text-zinc-300 hover:bg-zinc-800"
              disabled={loading}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
