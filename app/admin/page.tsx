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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Edit2, Trash2, Search, Loader2, ArrowUpDown } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import type { Map as MapType } from '@/lib/types';
import { EditMapModal } from './EditMapModal';
import { AdminLayout } from '@/components/AdminLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/contexts/LanguageContext';

export default function AdminPage() {
  const { token } = useAuth();
  const { t, locale } = useTranslation();
  const [maps, setMaps] = useState<MapType[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [deleteMap, setDeleteMap] = useState<MapType | null>(null);
  const [editMap, setEditMap] = useState<MapType | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [sortField, setSortField] = useState<'created_at' | 'downloads'>('created_at');
  const [sortAsc, setSortAsc] = useState(false);

  const fetchMaps = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('maps')
        .select('*')
        .order(sortField, { ascending: sortAsc });

      if (error) throw error;
      setMaps(data || []);
    } catch (err) {
      console.error('Failed to fetch maps:', err);
      toast.error(t('admin.loadMapsFailed'));
    } finally {
      setLoading(false);
    }
  }, [sortAsc, sortField, t]);

  useEffect(() => {
    fetchMaps();
  }, [fetchMaps]);

  const handleDelete = async () => {
    if (!deleteMap) return;

    try {
      const response = await fetch(`/api/admin/maps?id=${deleteMap.id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || t('admin.deleteFailed'));
      }

      toast.success(t('admin.deleteSuccess'));
      setDeleteMap(null);
      fetchMaps();
    } catch (err: any) {
      console.error('Delete error:', err);
      toast.error(err.message || t('admin.deleteFailed'));
    }
  };

  const toggleSort = (field: 'created_at' | 'downloads') => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const filteredMaps = maps.filter((map) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      map.name.toLowerCase().includes(query) ||
      map.author.toLowerCase().includes(query) ||
      map.mod_version.toLowerCase().includes(query)
    );
  });

  return (
    <AdminLayout>
      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('admin.searchMaps')}
            className="pl-10 bg-zinc-800 border-zinc-700 text-zinc-100"
          />
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-zinc-800/50">
              <TableRow className="hover:bg-transparent border-zinc-800">
                <TableHead className="text-zinc-400 font-medium">{t('admin.mapName')}</TableHead>
                <TableHead className="text-zinc-400 font-medium">{t('admin.mapAuthor')}</TableHead>
                <TableHead className="text-zinc-400 font-medium">{t('admin.mapModVersion')}</TableHead>
                <TableHead className="text-zinc-400 font-medium">
                  <button
                    onClick={() => toggleSort('downloads')}
                    className="flex items-center gap-1 hover:text-zinc-200 transition-colors"
                  >
                    {t('admin.mapDownloads')}
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </TableHead>
                <TableHead className="text-zinc-400 font-medium">
                  <button
                    onClick={() => toggleSort('created_at')}
                    className="flex items-center gap-1 hover:text-zinc-200 transition-colors"
                  >
                    {t('admin.mapUploadTime')}
                    <ArrowUpDown className="w-3.5 h-3.5" />
                  </button>
                </TableHead>
                <TableHead className="text-zinc-400 font-medium text-right">{t('admin.mapActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow className="border-zinc-800">
                  <TableCell colSpan={6} className="text-center py-12 text-zinc-500">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : filteredMaps.length === 0 ? (
                <TableRow className="border-zinc-800">
                  <TableCell colSpan={6} className="text-center py-12 text-zinc-500">
                    {t('admin.noMapData')}
                  </TableCell>
                </TableRow>
              ) : (
                filteredMaps.map((map) => (
                  <TableRow
                    key={map.id}
                    className="border-zinc-800 hover:bg-zinc-800/30"
                  >
                    <TableCell className="font-medium text-zinc-200">
                      {map.name}
                    </TableCell>
                    <TableCell className="text-zinc-300">{map.author}</TableCell>
                    <TableCell className="text-zinc-300">{map.mod_version}</TableCell>
                    <TableCell className="text-zinc-300">{map.downloads}</TableCell>
                    <TableCell className="text-zinc-400">
                      {format(new Date(map.created_at), 'yyyy-MM-dd HH:mm', {
                        locale: locale === 'zh' ? zhCN : enUS,
                      })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditMap(map);
                            setEditModalOpen(true);
                          }}
                          className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteMap(map)}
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

      {!loading && filteredMaps.length > 0 && (
        <p className="text-sm text-zinc-500 mt-6 text-center">
          {t('admin.totalMapsAdmin', { count: filteredMaps.length })}
        </p>
      )}

      <AlertDialog open={!!deleteMap} onOpenChange={() => setDeleteMap(null)}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('admin.deleteConfirm')}</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              {t('admin.deleteMapConfirm', { name: deleteMap?.name || '' })}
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

      <EditMapModal
        map={editMap}
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        onSuccess={fetchMaps}
      />
    </AdminLayout>
  );
}
