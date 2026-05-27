'use client';

import { useState } from 'react';
import { Map } from '@/lib/types';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, Calendar, User, FileJson } from 'lucide-react';
import Image from 'next/image';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { toast } from 'sonner';

interface MapCardProps {
  map: Map;
}

const placeholderImage = 'https://images.pexels.com/photos/1293120/pexels-photo-1293120.jpeg?auto=compress&cs=tinysrgb&w=800';

export function MapCard({ map }: MapCardProps) {
  const [downloadCount, setDownloadCount] = useState(map.downloads);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (isDownloading) return;
    setIsDownloading(true);

    try {
      // Use the server-side download proxy API (includes rate limiting + count increment)
      const response = await fetch(`/api/download/${map.id}`);

      if (response.status === 429) {
        const data = await response.json();
        toast.error(data.error || '下载太频繁，请稍后再试');
        setIsDownloading(false);
        return;
      }

      if (!response.ok) {
        throw new Error('下载失败');
      }

      // Download the file blob
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Get filename from Content-Disposition header, fallback to map name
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
      toast.error('下载失败，请重试');
    }

    setIsDownloading(false);
  };

  return (
    <Card className="group overflow-hidden bg-zinc-900/50 border-zinc-800 hover:border-zinc-700 transition-all duration-300 hover:shadow-xl hover:shadow-zinc-900/50">
      <div className="relative aspect-video overflow-hidden">
        <Image
          src={map.image_url || placeholderImage}
          alt={map.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/90 via-zinc-900/20 to-transparent" />
        <div className="absolute top-3 right-3 bg-black/50 backdrop-blur-sm rounded-full px-3 py-1 text-xs font-medium text-zinc-200 flex items-center gap-1.5">
          <FileJson className="w-3.5 h-3.5" />
          {map.mod_version}
        </div>
      </div>

      <CardHeader className="pb-3">
        <h3 className="text-lg font-semibold text-zinc-100 truncate">{map.name}</h3>
        <div className="flex items-center gap-1.5 text-sm text-zinc-400">
          <User className="w-4 h-4" />
          <span className="truncate">{map.author}</span>
        </div>
      </CardHeader>

      <CardContent className="pb-4">
        <p className="text-sm text-zinc-500 line-clamp-2 min-h-[40px]">
          {map.description || '暂无描述'}
        </p>
      </CardContent>

      <CardFooter className="pt-0 flex justify-between items-center border-t border-zinc-800">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-4 text-xs text-zinc-500">
            <span className="flex items-center gap-1">
              <Download className="w-3.5 h-3.5" />
              {downloadCount}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              {format(new Date(map.created_at), 'yyyy-MM-dd', { locale: zhCN })}
            </span>
          </div>
        </div>
        <Button
          onClick={handleDownload}
          size="sm"
          disabled={isDownloading}
          className="bg-emerald-600 hover:bg-emerald-500 text-white"
        >
          <Download className="w-4 h-4 mr-1.5" />
          下载
        </Button>
      </CardFooter>
    </Card>
  );
}
