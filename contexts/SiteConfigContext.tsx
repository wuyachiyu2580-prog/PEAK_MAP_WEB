'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { SiteConfigMap } from '@/lib/types';

type SiteConfigContextType = {
  config: SiteConfigMap;
  isLoading: boolean;
  refreshConfig: () => Promise<void>;
};

const defaultConfig: SiteConfigMap = {
  site_title: 'PEAK-MAP 地图仓库',
  site_heading: '地图画廊',
  site_footer: '© 2025 PEAK-MAP | 所有地图版权归原作者所有',
  home_description: '发现和分享最好的游戏地图',
  upload_hint: '填写地图信息并上传文件，JSON文件不超过2MB，图片不超过1MB',
  peak_manual_url: '',
  announcement_enabled: 'false',
  announcement_title: '更新公告',
  announcement_content: '',
  announcement_version: '',
};

const SiteConfigContext = createContext<SiteConfigContextType | undefined>(undefined);

export function SiteConfigProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<SiteConfigMap>(defaultConfig);
  const [isLoading, setIsLoading] = useState(true);

  const fetchConfig = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('site_config')
        .select('key, value');

      if (error) throw error;

      if (data && data.length > 0) {
        const configMap: SiteConfigMap = { ...defaultConfig };
        data.forEach((item: { key: string; value: string }) => {
          configMap[item.key] = item.value;
        });
        setConfig(configMap);
      }
    } catch (err) {
      console.error('Failed to fetch site config:', err);
      // Use default config on error
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConfig();
  }, [fetchConfig]);

  const refreshConfig = useCallback(async () => {
    setIsLoading(true);
    await fetchConfig();
  }, [fetchConfig]);

  return (
    <SiteConfigContext.Provider value={{ config, isLoading, refreshConfig }}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  const context = useContext(SiteConfigContext);
  if (context === undefined) {
    throw new Error('useSiteConfig must be used within a SiteConfigProvider');
  }
  return context;
}
