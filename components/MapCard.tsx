'use client';

import { useState } from 'react';
import { Map } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Download, Calendar, User, FileJson, Eye, Heart } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { zhCN, enUS } from 'date-fns/locale';
import { toast } from 'sonner';
import { useTranslation } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';

interface MapCardProps {
  map: Map;
}

const placeholderImage = 'https://images.pexels.com/photos/1293120/pexels-photo-1293120.jpeg?auto=compress&cs=tinysrgb&w=800';

export function MapCard({ map }: MapCardProps) {
  const { t, locale } = useTranslation();
  const { accessToken } = useAuth();
  const [downloadCount, setDownloadCount] = useState(map.downloads);
  const [likeCount, setLikeCount] = useState(map.likes || 0);
  const [liked, setLiked] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);

  const handleDownload = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isDownloading) return;
    setIsDownloading(true);

    try {
      const response = await fetch(`/api/download/${map.id}`);

      if (response.status === 429) {
        const data = await response.json();
        toast.error(data.error || t('mapCard.downloadTooFrequent'));
        setIsDownloading(false);
        return;
      }

      if (!response.ok) {
        throw new Error(t('mapCard.downloadFailed'));
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      const disposition = response.headers.get('content-disposition');
      let downloadName = `${map.name}.json`;
      if (disposition) {
        const match = disposition.match(/filename\*=UTF-8''(.+)/);
        if (match) {
          downloadName = decodeURIComponent(match[1]);
        }
      }
      link.download = downloadName;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setDownloadCount((prev: number) => prev + 1);
    } catch (err) {
      console.error('Download failed:', err);
      toast.error(t('mapCard.downloadFailed'));
    }

    setIsDownloading(false);
  };

  const dateLocale = locale === 'zh' ? zhCN : enUS;
  const hasJsonUpdate = (map.revision ?? 1) > 1;
  const jsonUpdatedAt = map.updated_at || map.created_at;

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isLiking) return;
    setIsLiking(true);
    try {
      const response = await fetch(`/api/maps/${map.id}/like`, {
        method: 'POST',
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(response.status === 503 ? t('account.likeUnavailable') : t('account.likeFailed'));
      }
      setLiked(result.liked);
      setLikeCount(result.likes);
    } catch (error: any) {
      toast.error(error.message || t('account.likeFailed'));
    } finally {
      setIsLiking(false);
    }
  };

  return (
    <>
      <Card
        className="group flex h-full flex-col overflow-hidden border-[#34415a] bg-[#17213a] text-slate-200 transition-all duration-300 hover:border-[#52627d] hover:shadow-xl hover:shadow-black/30 cursor-pointer"
        onClick={() => setDetailOpen(true)}
      >
        <div className="relative aspect-video overflow-hidden">
          <Image
            src={map.image_url || placeholderImage}
            alt={map.name}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111a2f]/55 via-transparent to-transparent" />
          <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full border border-slate-400/30 bg-[#0b1020]/90 px-3 py-1 font-mono text-xs font-medium tracking-wide text-slate-200 backdrop-blur-sm">
            <FileJson className="w-3.5 h-3.5" />
            {map.mod_version}
          </div>
          {hasJsonUpdate && (
            <div className="absolute right-3 top-3 rounded-full border border-emerald-300/30 bg-emerald-400/90 px-2.5 py-1 text-xs font-semibold text-emerald-950">
              {t('mapCard.updated')} · v{map.revision}
            </div>
          )}
          {/* Hover overlay hint */}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-black/30">
            <span className="flex items-center gap-2 bg-black/60 backdrop-blur-sm rounded-full px-4 py-2 text-sm text-white">
              <Eye className="w-4 h-4" />
              {t('mapCard.viewDetail')}
            </span>
          </div>
        </div>

        <CardHeader className="min-h-[104px] p-5 pb-3">
          <h3 className="line-clamp-2 text-xl font-semibold leading-tight text-slate-200">{map.name}</h3>
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <User className="w-4 h-4" />
            <span className="truncate">{map.author}</span>
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col p-5 pt-0">
          <p className="min-h-[48px] line-clamp-2 text-sm leading-6 text-slate-300">
            {map.description || t('mapCard.noDescription')}
          </p>
          <Button
            onClick={handleDownload}
            disabled={isDownloading}
            className="mt-5 h-11 w-full shrink-0 bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Download className="mr-2 h-4 w-4" />
            {t('mapCard.download')}
          </Button>
        </CardContent>

        <CardFooter className="justify-between gap-3 border-t border-[#34415a] bg-[#142038] px-5 py-3 text-xs text-slate-300">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex items-center gap-1 whitespace-nowrap">
              <Download className="h-3.5 w-3.5" />
              {downloadCount}
            </span>
            <button
              type="button"
              onClick={handleLike}
              disabled={isLiking}
              title={t(liked ? 'account.unlike' : 'account.like')}
              className={`flex items-center gap-1 whitespace-nowrap transition-colors ${liked ? 'text-rose-400' : 'hover:text-rose-300'}`}
            >
              <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} />
              {likeCount}
            </button>
          </div>
          <span
            className="flex shrink-0 items-center gap-1 whitespace-nowrap"
            title={t(hasJsonUpdate ? 'mapCard.lastUpdated' : 'mapCard.uploadTime')}
          >
            <Calendar className="h-3.5 w-3.5" />
            {format(new Date(hasJsonUpdate ? jsonUpdatedAt : map.created_at), 'yyyy-MM-dd', { locale: dateLocale })}
          </span>
        </CardFooter>
      </Card>

      {/* Detail Modal */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto bg-zinc-900 border-zinc-800 text-zinc-100 p-0">
          {/* Large image */}
          <div className="relative w-full aspect-video">
            <Image
              src={map.image_url || placeholderImage}
              alt={map.name}
              fill
              className="object-cover rounded-t-lg"
            />
            <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1.5 text-xs font-medium text-zinc-200 flex items-center gap-1.5">
              <FileJson className="w-3.5 h-3.5" />
              {map.mod_version}
            </div>
          </div>

          <div className="p-6 space-y-5">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-zinc-100">
                {map.name}
              </DialogTitle>
            </DialogHeader>

            {/* Meta info grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-zinc-800/50 rounded-lg p-3">
                <p className="text-xs text-zinc-500 mb-1">{t('mapCard.author')}</p>
                <p className="text-sm font-medium text-zinc-200 truncate">{map.author}</p>
              </div>
              <div className="bg-zinc-800/50 rounded-lg p-3">
                <p className="text-xs text-zinc-500 mb-1">{t('mapCard.modVersion')}</p>
                <p className="text-sm font-medium text-zinc-200">{map.mod_version}</p>
              </div>
              <div className="bg-zinc-800/50 rounded-lg p-3">
                <p className="text-xs text-zinc-500 mb-1">{t('mapCard.downloads')}</p>
                <p className="text-sm font-medium text-zinc-200">{downloadCount}</p>
              </div>
              <div className="bg-zinc-800/50 rounded-lg p-3">
                <p className="text-xs text-zinc-500 mb-1">{t('account.likes')}</p>
                <p className="text-sm font-medium text-zinc-200">{likeCount}</p>
              </div>
              <div className="bg-zinc-800/50 rounded-lg p-3">
                <p className="text-xs text-zinc-500 mb-1">{t('mapCard.uploadTime')}</p>
                <p className="text-sm font-medium text-zinc-200">
                  {format(new Date(map.created_at), 'yyyy-MM-dd', { locale: dateLocale })}
                </p>
              </div>
              {hasJsonUpdate && (
                <div className="bg-emerald-900/20 rounded-lg p-3">
                  <p className="text-xs text-emerald-300/70 mb-1">{t('mapCard.lastUpdated')}</p>
                  <p className="text-sm font-medium text-emerald-200">
                    {format(new Date(jsonUpdatedAt), 'yyyy-MM-dd', { locale: dateLocale })} · v{map.revision}
                  </p>
                </div>
              )}
            </div>

            {/* Full description */}
            <div>
              <h4 className="text-sm font-medium text-zinc-400 mb-2">{t('mapCard.description')}</h4>
              <div className="bg-zinc-800/30 rounded-lg p-4">
                <p className="text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
                  {map.description || t('mapCard.noDescription')}
                </p>
              </div>
            </div>

            {/* Download button */}
            <div className="flex justify-end pt-2">
              <Button
                onClick={handleDownload}
                disabled={isDownloading}
                className="bg-emerald-600 hover:bg-emerald-500 text-white px-6"
              >
                <Download className="w-4 h-4 mr-2" />
                {t('mapCard.download')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
