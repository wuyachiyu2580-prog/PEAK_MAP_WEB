'use client';

import { useState, useEffect } from 'react';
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
import { Upload, X, FileJson, Image as ImageIcon, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useSiteConfig } from '@/contexts/SiteConfigContext';
import { useTranslation } from '@/contexts/LanguageContext';
import type { ModVersion } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';

interface UploadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const MAX_JSON_SIZE = 2 * 1024 * 1024; // 2MB
const MAX_IMAGE_SIZE = 1 * 1024 * 1024; // 1MB

export function UploadModal({ open, onOpenChange, onSuccess }: UploadModalProps) {
  const { config } = useSiteConfig();
  const { t } = useTranslation();
  const { accessToken, user } = useAuth();
  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const [modVersion, setModVersion] = useState('');
  const [description, setDescription] = useState('');
  const [jsonFile, setJsonFile] = useState<File | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [modVersions, setModVersions] = useState<ModVersion[]>([]);
  const defaultAuthor = user?.user_metadata?.nickname?.trim() || user?.email?.split('@')[0] || '';

  useEffect(() => {
    if (open) {
      fetchModVersions();
      setAuthor(defaultAuthor);
    }
  }, [open, defaultAuthor]);

  const fetchModVersions = async () => {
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
  };

  const resetForm = () => {
    setName('');
    setAuthor('');
    setModVersion('');
    setDescription('');
    setJsonFile(null);
    setImageFile(null);
  };

  const handleJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_JSON_SIZE) {
      toast.error(t('upload.jsonTooLarge'));
      return;
    }

    if (!file.name.endsWith('.json')) {
      toast.error(t('upload.jsonInvalidExt'));
      return;
    }

    setJsonFile(file);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error(t('upload.imageTooLarge'));
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error(t('upload.imageInvalidType'));
      return;
    }

    setImageFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name || !author || !modVersion || !jsonFile) {
      toast.error(t('upload.requiredFields'));
      return;
    }

    setLoading(true);

    try {
      // Use server-side upload API for security validation
      const formData = new FormData();
      formData.append('name', name);
      formData.append('author', author);
      formData.append('mod_version', modVersion);
      formData.append('description', description);
      formData.append('json_file', jsonFile);
      if (imageFile) {
        formData.append('image_file', imageFile);
      }

      const response = await fetch('/api/upload', {
        method: 'POST',
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || t('upload.failed'));
      }

      toast.success(t('upload.success'));
      resetForm();
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      console.error('Upload error:', err);
      toast.error(err.message || t('upload.failedRetry'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-zinc-900 border-zinc-800 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            <Upload className="w-5 h-5" />
            {t('upload.title')}
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            {config.upload_hint || t('upload.hint')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-zinc-300">
                {t('upload.mapName')} <span className="text-red-400">*</span>
              </Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('upload.mapNamePlaceholder')}
                className="bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="author" className="text-zinc-300">
                {t('upload.author')} <span className="text-red-400">*</span>
              </Label>
              <Input
                id="author"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={t('upload.authorPlaceholder')}
                className="bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="modVersion" className="text-zinc-300">
              {t('upload.modVersion')} <span className="text-red-400">*</span>
            </Label>
            {modVersions.length > 0 ? (
              <Select value={modVersion} onValueChange={setModVersion}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-100">
                  <SelectValue placeholder={t('upload.modVersionPlaceholder')} />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-zinc-100">
                  {modVersions.map((v) => (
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
                id="modVersion"
                value={modVersion}
                onChange={(e) => setModVersion(e.target.value)}
                placeholder={t('upload.modVersionInput')}
                className="bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
                required
              />
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description" className="text-zinc-300">
              {t('upload.description')}
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('upload.descriptionPlaceholder')}
              className="bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500 min-h-[100px]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="jsonFile" className="text-zinc-300">
                {t('upload.jsonFile')} <span className="text-red-400">*</span>
              </Label>
              <div className="flex items-center gap-2">
                <label className="flex-1">
                  <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg cursor-pointer hover:bg-zinc-750 transition-colors">
                    <FileJson className="w-4 h-4 text-zinc-400" />
                    <span className="text-sm text-zinc-300 truncate">
                      {jsonFile ? jsonFile.name : t('upload.selectJson')}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleJsonUpload}
                    className="hidden"
                  />
                </label>
                {jsonFile && (
                  <button
                    type="button"
                    onClick={() => setJsonFile(null)}
                    className="p-2 hover:bg-zinc-800 rounded-md transition-colors"
                  >
                    <X className="w-4 h-4 text-zinc-500" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="imageFile" className="text-zinc-300">
                {t('upload.coverImage')}
              </Label>
              <div className="flex items-center gap-2">
                <label className="flex-1">
                  <div className="flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-800 border border-zinc-700 rounded-lg cursor-pointer hover:bg-zinc-750 transition-colors">
                    <ImageIcon className="w-4 h-4 text-zinc-400" />
                    <span className="text-sm text-zinc-300 truncate">
                      {imageFile ? imageFile.name : t('upload.selectImage')}
                    </span>
                  </div>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/gif,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
                {imageFile && (
                  <button
                    type="button"
                    onClick={() => setImageFile(null)}
                    className="p-2 hover:bg-zinc-800 rounded-md transition-colors"
                  >
                    <X className="w-4 h-4 text-zinc-500" />
                  </button>
                )}
              </div>
            </div>
          </div>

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
              {t('upload.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
