'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BookOpen, Globe, Gamepad2, Map } from 'lucide-react';
import { useTranslation } from '@/contexts/LanguageContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

export default function DocsPage() {
  const { t } = useTranslation();

  const sections = [
    {
      title: t('docs.sections.worldGen'),
      icon: Globe,
      params: [
        { name: 'world_size', type: 'number', description: t('docs.params.world_size'), example: '256' },
        { name: 'seed', type: 'number', description: t('docs.params.seed'), example: '12345' },
        { name: 'biome_scale', type: 'number', description: t('docs.params.biome_scale'), example: '1.5' },
        { name: 'water_level', type: 'number', description: t('docs.params.water_level'), example: '0.4' },
        { name: 'mountain_height', type: 'number', description: t('docs.params.mountain_height'), example: '100' },
        { name: 'tree_density', type: 'number', description: t('docs.params.tree_density'), example: '0.6' },
        { name: 'ore_frequency', type: 'number', description: t('docs.params.ore_frequency'), example: '0.3' },
      ],
    },
    {
      title: t('docs.sections.gameRules'),
      icon: Gamepad2,
      params: [
        { name: 'max_players', type: 'number', description: t('docs.params.max_players'), example: '8' },
        { name: 'day_length', type: 'number', description: t('docs.params.day_length'), example: '600' },
        { name: 'difficulty', type: 'string', description: t('docs.params.difficulty'), example: 'normal' },
        { name: 'friendly_fire', type: 'boolean', description: t('docs.params.friendly_fire'), example: 'false' },
        { name: 'respawn_time', type: 'number', description: t('docs.params.respawn_time'), example: '10' },
        { name: 'allow_pvp', type: 'boolean', description: t('docs.params.allow_pvp'), example: 'true' },
        { name: 'resource_multiplier', type: 'number', description: t('docs.params.resource_multiplier'), example: '1.0' },
      ],
    },
    {
      title: t('docs.sections.mapParams'),
      icon: Map,
      params: [
        { name: 'spawn_point', type: 'object', description: t('docs.params.spawn_point'), example: '{ "x": 128, "y": 128 }' },
        { name: 'map_name', type: 'string', description: t('docs.params.map_name'), example: '"Canyon Battle"' },
        { name: 'map_description', type: 'string', description: t('docs.params.map_description'), example: '"A challenging canyon map"' },
        { name: 'objectives', type: 'array', description: t('docs.params.objectives'), example: '["Eliminate enemies", "Capture point"]' },
        { name: 'time_limit', type: 'number', description: t('docs.params.time_limit'), example: '300' },
        { name: 'weather', type: 'string', description: t('docs.params.weather'), example: 'clear' },
        { name: 'restricted_areas', type: 'array', description: t('docs.params.restricted_areas'), example: '[{ "x1": 0, "y1": 0, "x2": 10, "y2": 10 }]' },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="sticky top-0 z-50 bg-zinc-900/80 backdrop-blur-lg border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="w-7 h-7 text-emerald-500" />
              <h1 className="text-2xl font-bold text-zinc-100">{t('docs.title')}</h1>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <Link href="/">
                <Button
                  variant="ghost"
                  className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {t('common.backToHome')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <p className="text-zinc-400 text-lg">
            {t('docs.intro')}
          </p>
        </div>

        <div className="space-y-10">
          {sections.map((section) => {
            const Icon = section.icon;
            return (
              <section key={section.title}>
                <div className="flex items-center gap-3 mb-4">
                  <Icon className="w-6 h-6 text-emerald-500" />
                  <h2 className="text-xl font-semibold text-zinc-100">{section.title}</h2>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-zinc-800/50">
                        <tr>
                          <th className="text-left px-4 py-3 text-sm font-medium text-zinc-400">{t('docs.columns.param')}</th>
                          <th className="text-left px-4 py-3 text-sm font-medium text-zinc-400">{t('docs.columns.type')}</th>
                          <th className="text-left px-4 py-3 text-sm font-medium text-zinc-400">{t('docs.columns.description')}</th>
                          <th className="text-left px-4 py-3 text-sm font-medium text-zinc-400">{t('docs.columns.example')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800">
                        {section.params.map((param) => (
                          <tr key={param.name} className="hover:bg-zinc-800/30">
                            <td className="px-4 py-3">
                              <code className="text-sm font-mono text-emerald-400 bg-zinc-800 px-2 py-0.5 rounded">
                                {param.name}
                              </code>
                            </td>
                            <td className="px-4 py-3">
                              <span className="text-sm text-zinc-400 bg-zinc-800 px-2 py-0.5 rounded">
                                {param.type}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-zinc-300">
                              {param.description}
                            </td>
                            <td className="px-4 py-3">
                              <code className="text-sm font-mono text-zinc-400">
                                {param.example}
                              </code>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        <div className="mt-12 p-6 bg-zinc-900 border border-zinc-800 rounded-xl">
          <h3 className="text-lg font-semibold text-zinc-100 mb-3">{t('docs.jsonExample')}</h3>
          <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-sm text-zinc-300 font-mono">
{`{
  "map_name": "Canyon Battle",
  "map_description": "A challenging canyon map",
  "world_size": 256,
  "seed": 12345,
  "biome_scale": 1.5,
  "water_level": 0.4,
  "spawn_point": { "x": 128, "y": 128 },
  "max_players": 8,
  "difficulty": "normal",
  "day_length": 600,
  "objectives": ["Eliminate enemies", "Capture point"],
  "time_limit": 300,
  "weather": "clear"
}`}
          </pre>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-zinc-500">
            {t('docs.footer')}
          </p>
        </div>
      </main>
    </div>
  );
}
