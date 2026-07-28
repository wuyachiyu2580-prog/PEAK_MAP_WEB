'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
import { sanitizeSearchQuery } from '@/lib/api-utils';

const PAGE_SIZE = 12;

export default function Home() {
  const { config } = useSiteConfig();
  const { t } = useTranslation();
  const [maps, setMaps] = useState<MapType[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const requestIdRef = useRef(0);

  // Update document title from config
  useEffect(() => {
    document.title = config.site_title || t('home.title');
  }, [config.site_title, t]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [searchQuery]);

  const fetchMaps = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const from = (currentPage - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let query = supabase
        .from('maps')
        .select('*', { count: 'exact' });

      // Apply search filter
      const safeSearchQuery = sanitizeSearchQuery(debouncedSearchQuery);
      if (safeSearchQuery) {
        query = query.or(
          `name.ilike.%${safeSearchQuery}%,author.ilike.%${safeSearchQuery}%,mod_version.ilike.%${safeSearchQuery}%`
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
      if (requestId === requestIdRef.current) {
        setMaps(data || []);
        setTotalCount(count || 0);
      }
    } catch (err) {
      console.error('Failed to fetch maps:', err);
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [currentPage, debouncedSearchQuery, sortBy]);

  useEffect(() => {
    fetchMaps();
  }, [fetchMaps]);

  // Reset to page 1 when search or sort changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearchQuery, sortBy]);

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const handleUploadSuccess = () => {
    fetchMaps();
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0a1224]">
      <header className="sticky top-0 z-50 border-b border-[#25304a] bg-[#0c1426]/90 backdrop-blur-lg">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-3 flex-shrink-0">
              <Map className="w-8 h-8 text-emerald-500" />
              <h1 className="text-2xl font-bold text-zinc-100">
                {config.site_heading || t('home.gallery')}
              </h1>
            </div>

            <div className="flex min-w-0 flex-1 flex-col sm:flex-row items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <div className="relative min-w-0 flex-1 w-full sm:max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('home.searchPlaceholder')}
                  className="pl-10 bg-zinc-800 border-zinc-700 text-zinc-100 placeholder:text-zinc-500"
                />
              </div>

              <div className="flex w-full flex-wrap items-center justify-end gap-1 sm:w-auto sm:flex-nowrap sm:gap-2">
                <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
                  <SelectTrigger className="w-36 shrink-0 bg-zinc-800 border-zinc-700 text-zinc-100">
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
                  className="shrink-0 bg-emerald-600 px-2 hover:bg-emerald-500 text-white 2xl:px-4"
                  title={t('home.upload')}
                  aria-label={t('home.upload')}
                >
                  <Upload className="w-4 h-4 2xl:mr-2" />
                  <span className="hidden 2xl:inline">{t('home.upload')}</span>
                </Button>

                <Link href="/docs">
                  <Button
                    variant="ghost"
                    className="shrink-0 px-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 2xl:px-3"
                    title={t('home.docs')}
                    aria-label={t('home.docs')}
                  >
                    <BookOpen className="w-4 h-4 2xl:mr-2" />
                    <span className="hidden 2xl:inline">{t('home.docs')}</span>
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
                      className="shrink-0 px-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 2xl:px-3"
                      title={t('home.downloadOffline')}
                    >
                      <Download className="w-4 h-4 2xl:mr-2" />
                      <span className="hidden 2xl:inline">{t('home.downloadOffline')}</span>
                    </Button>
                  </a>
                )}

                <Link href="/admin">
                  <Button
                    variant="ghost"
                    className="shrink-0 px-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 2xl:px-3"
                    title={t('home.admin')}
                    aria-label={t('home.admin')}
                  >
                    <Settings className="w-4 h-4 2xl:mr-2" />
                    <span className="hidden 2xl:inline">{t('home.admin')}</span>
                  </Button>
                </Link>

                <Link href="/account">
                  <Button
                    variant="ghost"
                    className="shrink-0 px-2 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 2xl:px-3"
                    title={t('account.accountLink')}
                    aria-label={t('account.accountLink')}
                  >
                    <UserCircle className="w-4 h-4 2xl:mr-2" />
                    <span className="hidden 2xl:inline">{t('account.accountLink')}</span>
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
