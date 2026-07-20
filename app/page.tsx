'use client';

import { useState, useEffect, useCallback } from 'react';
import { MapCard } from '@/components/MapCard';
import { UploadModal } from '@/components/UploadModal';
import { Pagination } from '@/components/Pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Map, Search, Upload, Filter, Settings, BookOpen, Download, UserCircle } from 'lucide-react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import type { Map as MapType, SortOption } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useSiteConfig } from '@/contexts/SiteConfigContext';
import { useTranslation } from '@/contexts/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { AnnouncementModal } from '@/components/AnnouncementModal';

const PAGE_SIZE = 12;

export default function Home() {
  const { config } = useSiteConfig();
  const { t } = useTranslation();
  const [maps, setMaps] = useState<MapType[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Update document title from config
  useEffect(() => {
    document.title = config.site_title || t('home.title');
  }, [config.site_title]);

  const fetchMaps = useCallback(async () => {
    setLoading(true);
    try {
      const from = (currentPage - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let query = supabase
        .from('maps')
        .select('*', { count: 'exact' });

      // Apply search filter
      if (searchQuery) {
        query = query.or(
          `name.ilike.%${searchQuery}%,author.ilike.%${searchQuery}%,mod_version.ilike.%${searchQuery}%`
        );
      }

      // Apply sort
      if (sortBy === 'newest') {
        query = query.order('created_at', { ascending: false });
      } else if (sortBy === 'downloads') {
        query = query.order('downloads', { ascending: false });
      }

      // Apply pagination
      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) throw error;
      setMaps(data || []);
      setTotalCount(count || 0);
    } catch (err) {
      console.error('Failed to fetch maps:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchQuery, sortBy]);

  useEffect(() => {
    fetchMaps();
  }, [fetchMaps]);

  // Reset to page 1 when search or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, sortBy]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const handleUploadSuccess = () => {
    fetchMaps();
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      <header className="sticky top-0 z-50 bg-zinc-900/80 backdrop-blur-lg border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex items-center gap-3 flex-shrink-0">
              <Map className="w-8 h-8 text-emerald-500" />
              <h1 className="text-2xl font-bold text-zinc-100">
                {config.site_heading || t('home.gallery')}
              </h1>
            </div>

            <div className="flex flex-1 flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 w-full sm:max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('home.searchPlaceholder')}
                  className="pl-10 bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
                />
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
                  <SelectTrigger className="w-full sm:w-40 bg-zinc-800 border-zinc-700 text-zinc-100">
                    <Filter className="w-4 h-4 mr-2 text-zinc-500" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-800 border-zinc-700 text-zinc-100">
                    <SelectItem value="newest" className="hover:bg-zinc-700 focus:bg-zinc-700">
                      {t('home.sortNewest')}
                    </SelectItem>
                    <SelectItem value="downloads" className="hover:bg-zinc-700 focus:bg-zinc-700">
                      {t('home.sortDownloads')}
                    </SelectItem>
                  </SelectContent>
                </Select>

                <Button
                  onClick={() => setUploadModalOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white flex-shrink-0"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {t('home.upload')}
                </Button>

                <Link href="/docs">
                  <Button
                    variant="ghost"
                    className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                  >
                    <BookOpen className="w-4 h-4 mr-2" />
                    {t('home.docs')}
                  </Button>
                </Link>

                {config.peak_manual_url && config.peak_manual_url !== '/peak-docs/index.html' && (
                  <a
                    href={config.peak_manual_url}
                    download
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button
                      variant="ghost"
                      className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                      title="下载完整 HTML 到本地离线查看"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      {t('home.downloadOffline')}
                    </Button>
                  </a>
                )}

                <Link href="/admin">
                  <Button
                    variant="ghost"
                    className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    {t('home.admin')}
                  </Button>
                </Link>

                <Link href="/account">
                  <Button
                    variant="ghost"
                    className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                  >
                    <UserCircle className="w-4 h-4 mr-2" />
                    {t('account.accountLink')}
                  </Button>
                </Link>

                <LanguageSwitcher />
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1">
        {config.home_description && !searchQuery && (
          <p className="text-center text-zinc-400 mb-8 text-lg">
            {config.home_description}
          </p>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-video rounded-lg bg-zinc-800" />
                <Skeleton className="h-6 w-3/4 bg-zinc-800" />
                <Skeleton className="h-4 w-1/2 bg-zinc-800" />
                <Skeleton className="h-10 w-full bg-zinc-800" />
              </div>
            ))}
          </div>
        ) : maps.length === 0 ? (
          <div className="text-center py-20">
            <Map className="w-16 h-16 text-zinc-700 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-zinc-500 mb-2">{t('home.noMaps')}</h3>
            <p className="text-zinc-600 mb-6">
              {searchQuery ? t('home.noMapsSearch') : t('home.noMapsEmpty')}
            </p>
            {!searchQuery && (
              <Button
                onClick={() => setUploadModalOpen(true)}
                variant="outline"
                className="border-zinc-700 text-zinc-400 hover:bg-zinc-800"
              >
                {t('home.uploadFirst')}
              </Button>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-zinc-500">
                {t('home.totalMaps', { count: totalCount })}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {maps.map((map) => (
                <MapCard key={map.id} map={map} />
              ))}
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          </>
        )}
      </main>

      {config.site_footer && (
        <footer className="border-t border-zinc-800 py-6">
          <p className="text-center text-sm text-zinc-500">
            {config.site_footer}
          </p>
        </footer>
      )}

      <UploadModal
        open={uploadModalOpen}
        onOpenChange={setUploadModalOpen}
        onSuccess={handleUploadSuccess}
      />

      <AnnouncementModal />
    </div>
  );
}
