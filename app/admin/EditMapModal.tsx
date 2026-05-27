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
import { Edit2, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import type { Map, ModVersion } from '@/lib/types';
import { useAuth } from '@/contexts/AuthContext';

interface EditMapModalProps {
  map: Map | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditMapModal({ map, open, onOpenChange, onSuccess }: EditMapModalProps) {
  const { token } = useAuth();
  const [name, setName] = useState('');
  const [author, setAuthor] = useState('');
  const [modVersion, setModVersion] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [modVersions, setModVersions] = useState<ModVersion[]>([]);

  useEffect(() => {
    if (map) {
      setName(map.name);
      setAuthor(map.author);
      setModVersion(map.mod_version);
      setDescription(map.description);
    }
  }, [map]);

  useEffect(() => {
    if (open) {
      fetchModVersions();
    }
  }, [open]);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!map) return;

    if (!name || !author || !modVersion) {
      toast.error('请填写必填项');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/admin/maps', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: map.id,
          name,
          author,
          mod_version: modVersion,
          description,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || '更新失败');
      }

      toast.success('地图更新成功');
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      console.error('Update error:', err);
      toast.error(err.message || '更新失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] bg-zinc-900 border-zinc-800 text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold flex items-center gap-2">
            <Edit2 className="w-5 h-5" />
            编辑地图
          </DialogTitle>
          <DialogDescription className="text-zinc-400">
            修改地图信息
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 mt-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name" className="text-zinc-300">
                地图名称 <span className="text-red-400">*</span>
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
                作者 <span className="text-red-400">*</span>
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
              MOD版本 <span className="text-red-400">*</span>
            </Label>
            {modVersions.length > 0 ? (
              <Select value={modVersion} onValueChange={setModVersion}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-zinc-100">
                  <SelectValue placeholder="选择MOD版本" />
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
              介绍
            </Label>
            <Textarea
              id="edit-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-zinc-800 border-zinc-700 text-zinc-100 min-h-[100px]"
            />
          </div>

          <DialogFooter className="mt-6 gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="bg-transparent border-zinc-700 text-zinc-300 hover:bg-zinc-800"
              disabled={loading}
            >
              取消
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-500 text-white"
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              保存
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
