'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Save, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { useSiteConfig } from '@/contexts/SiteConfigContext';
import { useTranslation } from '@/contexts/LanguageContext';
import type { SiteConfig } from '@/lib/types';
import { AdminLayout } from '@/components/AdminLayout';
import { useAuth } from '@/contexts/AuthContext';

export default function SettingsPage() {
  const { token } = useAuth();
  const { t } = useTranslation();
  const { refreshConfig } = useSiteConfig();
  const [configs, setConfigs] = useState<SiteConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});

  const fetchConfigs = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('site_config')
        .select('*')
        .order('key');

      if (error) throw error;
      setConfigs(data || []);

      // Initialize edited values
      const values: Record<string, string> = {};
      (data || []).forEach((item: SiteConfig) => {
        values[item.key] = item.value;
      });
      setEditedValues(values);
    } catch (err) {
      console.error('Failed to fetch configs:', err);
      toast.error(t('admin.loadConfigFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchConfigs();
  }, [fetchConfigs]);

  const handleValueChange = (key: string, value: string) => {
    setEditedValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      // Find changed configs
      const updates = configs.filter(
        (config: SiteConfig) => editedValues[config.key] !== config.value
      );

      if (updates.length === 0) {
        toast.info(t('common.noChanges'));
        setSaving(false);
        return;
      }

      // Use the protected API for batch update
      const response = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          settings: updates.map((config: SiteConfig) => ({
            key: config.key,
            value: editedValues[config.key],
          })),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || t('admin.saveFailed'));
      }

      toast.success(t('admin.savedCount', { count: updates.length }));
      await refreshConfig();
      fetchConfigs();
    } catch (err: any) {
      console.error('Save error:', err);
      toast.error(err.message || t('admin.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const configLabels: Record<string, string> = {
    site_title: t('admin.configLabels.site_title'),
    site_heading: t('admin.configLabels.site_heading'),
    site_footer: t('admin.configLabels.site_footer'),
    home_description: t('admin.configLabels.home_description'),
    upload_hint: t('admin.configLabels.upload_hint'),
    max_json_size_mb: t('admin.configLabels.max_json_size_mb'),
    max_image_size_mb: t('admin.configLabels.max_image_size_mb'),
    upload_rate_limit: t('admin.configLabels.upload_rate_limit'),
    upload_rate_window_seconds: t('admin.configLabels.upload_rate_window_seconds'),
  };

  const isLongText = (key: string) => {
    return ['site_footer', 'home_description', 'upload_hint'].includes(key);
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-zinc-100">{t('admin.siteSettings')}</h2>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => { refreshConfig(); toast.success(t('admin.configRefreshed')); }}
            variant="outline"
            size="sm"
            className="border-zinc-700 text-zinc-300 hover:bg-zinc-800"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('admin.refreshConfig')}
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-emerald-600 hover:bg-emerald-500 text-white"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {t('admin.saveAllChanges')}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
          <div className="space-y-6">
            {configs.map((config) => (
              <div key={config.key} className="space-y-2">
                <Label className="text-zinc-300 font-medium">
                  {configLabels[config.key] || config.key}
                </Label>
                {config.description && (
                  <p className="text-xs text-zinc-500">{config.description}</p>
                )}
                {isLongText(config.key) ? (
                  <Textarea
                    value={editedValues[config.key] || ''}
                    onChange={(e) => handleValueChange(config.key, e.target.value)}
                    className="bg-zinc-800 border-zinc-700 text-zinc-100 min-h-[80px]"
                  />
                ) : (
                  <Input
                    value={editedValues[config.key] || ''}
                    onChange={(e) => handleValueChange(config.key, e.target.value)}
                    className="bg-zinc-800 border-zinc-700 text-zinc-100"
                  />
                )}
                {editedValues[config.key] !== config.value && (
                  <p className="text-xs text-amber-400">{t('common.modified')}</p>
                )}
              </div>
            ))}
          </div>

          {configs.length === 0 && (
            <p className="text-center text-zinc-500 py-8">
              {t('admin.noConfigItems')}
            </p>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
