'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Plus, Edit2, Trash2, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import type { ModVersion } from '@/lib/types';
import { AdminLayout } from '@/components/AdminLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';

export default function ModVersionsPage() {
  const { token } = useAuth();
  const { t, locale } = useTranslation();
  const [versions, setVersions] = useState<ModVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingVersion, setEditingVersion] = useState<ModVersion | null>(null);
  const [versionName, setVersionName] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteVersion, setDeleteVersion] = useState<ModVersion | null>(null);

  const fetchVersions = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('mod_versions')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVersions(data || []);
    } catch (err) {
      console.error('Failed to fetch versions:', err);
      toast.error(t('admin.loadVersionsFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  const openAddDialog = () => {
    setEditingVersion(null);
    setVersionName('');
    setDialogOpen(true);
  };

  const openEditDialog = (version: ModVersion) => {
    setEditingVersion(version);
    setVersionName(version.version_name);
    setDialogOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!versionName.trim()) {
      toast.error(t('admin.versionNameRequired'));
      return;
    }

    setSaving(true);

    try {
      if (editingVersion) {
        const response = await fetch('/api/admin/mod-versions', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ id: editingVersion.id, version_name: versionName.trim() }),
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || t('admin.versionUpdateFailed'));
        }
        toast.success(t('admin.versionUpdateSuccess'));
      } else {
        const response = await fetch('/api/admin/mod-versions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ version_name: versionName.trim() }),
        });
        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || t('admin.versionAddFailed'));
        }
        toast.success(t('admin.versionAddSuccess'));
      }

      setDialogOpen(false);
      setVersionName('');
      fetchVersions();
    } catch (err: any) {
      console.error('Save error:', err);
      toast.error(err.message || t('admin.versionSaveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteVersion) return;

    try {
      const response = await fetch(`/api/admin/mod-versions?id=${deleteVersion.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || t('admin.versionDeleteFailed'));
      }

      toast.success(t('admin.versionDeleteSuccess'));
      setDeleteVersion(null);
      fetchVersions();
    } catch (err: any) {
      console.error('Delete error:', err);
      toast.error(err.message || t('admin.versionDeleteFailed'));
    }
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-zinc-100">{t('admin.versionManage')}</h2>
        <Button
          onClick={openAddDialog}
          className="bg-emerald-600 hover:bg-emerald-500 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          {t('admin.addVersion')}
        </Button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-zinc-800/50">
              <TableRow className="hover:bg-transparent border-zinc-800">
                <TableHead className="text-zinc-400 font-medium">{t('admin.versionName')}</TableHead>
                <TableHead className="text-zinc-400 font-medium">{t('admin.versionCreatedAt')}</TableHead>
                <TableHead className="text-zinc-400 font-medium text-right">{t('admin.versionActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow className="border-zinc-800">
                  <TableCell colSpan={3} className="text-center py-12 text-zinc-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : versions.length === 0 ? (
                <TableRow className="border-zinc-800">
                  <TableCell colSpan={3} className="text-center py-12 text-zinc-500">
                    {t('admin.noVersionData')}
                  </TableCell>
                </TableRow>
              ) : (
                versions.map((version) => (
                  <TableRow
                    key={version.id}
                    className="border-zinc-800 hover:bg-zinc-800/30"
                  >
                    <TableCell className="font-medium text-zinc-200">
                      {version.version_name}
                    </TableCell>
                    <TableCell className="text-zinc-400">
                      {format(new Date(version.created_at), 'yyyy-MM-dd HH:mm', {
                        locale: locale === 'zh' ? zhCN : enUS,
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditDialog(version)}
                          className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteVersion(version)}
                          className="text-red-400 hover:text-red-300 hover:bg-zinc-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[400px] bg-zinc-900 border-zinc-800 text-zinc-100">
          <DialogHeader>
            <DialogTitle>
              {editingVersion ? t('admin.editVersion') : t('admin.addVersionTitle')}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 mt-4">
            <Input
              value={versionName}
              onChange={(e) => setVersionName(e.target.value)}
              placeholder={t('admin.versionNamePlaceholder')}
              className="bg-zinc-800 border-zinc-700 text-zinc-100"
              required
            />
            <DialogFooter className="gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="bg-transparent border-zinc-700 text-zinc-300 hover:bg-zinc-800"
                disabled={saving}
              >
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {t('common.save')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteVersion} onOpenChange={() => setDeleteVersion(null)}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('admin.deleteConfirm')}</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              {t('admin.deleteVersionConfirm', { name: deleteVersion?.version_name || '' })}
              <br /><br />
              <span className="text-amber-400">
                {t('admin.deleteVersionWarning')}
              </span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700">
              {t('common.cancel')}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-500 text-white"
            >
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
