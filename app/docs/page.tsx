'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowLeft, BookOpen, Globe, Gamepad2, Map } from 'lucide-react';

const sections = [
  {
    title: '世界生成参数',
    icon: Globe,
    params: [
      { name: 'world_size', type: 'number', description: '世界大小（格子数），推荐范围 64-512', example: '256' },
      { name: 'seed', type: 'number', description: '随机种子，相同种子生成相同地形', example: '12345' },
      { name: 'biome_scale', type: 'number', description: '生物群系缩放比例，值越大生物群系越大', example: '1.5' },
      { name: 'water_level', type: 'number', description: '水面高度（0-1），决定海洋/湖泊比例', example: '0.4' },
      { name: 'mountain_height', type: 'number', description: '山脉最大高度', example: '100' },
      { name: 'tree_density', type: 'number', description: '树木密度（0-1）', example: '0.6' },
      { name: 'ore_frequency', type: 'number', description: '矿石生成频率', example: '0.3' },
    ],
  },
  {
    title: '游戏规则',
    icon: Gamepad2,
    params: [
      { name: 'max_players', type: 'number', description: '最大玩家数量', example: '8' },
      { name: 'day_length', type: 'number', description: '一天的时长（秒）', example: '600' },
      { name: 'difficulty', type: 'string', description: '难度级别：easy / normal / hard / extreme', example: 'normal' },
      { name: 'friendly_fire', type: 'boolean', description: '是否开启友伤', example: 'false' },
      { name: 'respawn_time', type: 'number', description: '重生等待时间（秒）', example: '10' },
      { name: 'allow_pvp', type: 'boolean', description: '是否允许 PVP', example: 'true' },
      { name: 'resource_multiplier', type: 'number', description: '资源倍率', example: '1.0' },
    ],
  },
  {
    title: '地图特定参数',
    icon: Map,
    params: [
      { name: 'spawn_point', type: 'object', description: '出生点坐标 { x, y }', example: '{ "x": 128, "y": 128 }' },
      { name: 'map_name', type: 'string', description: '地图显示名称', example: '"峡谷争霸"' },
      { name: 'map_description', type: 'string', description: '地图描述', example: '"一个充满挑战的峡谷地图"' },
      { name: 'objectives', type: 'array', description: '任务目标列表', example: '["消灭所有敌人", "占领据点"]' },
      { name: 'time_limit', type: 'number', description: '时间限制（秒），0 表示无限制', example: '300' },
      { name: 'weather', type: 'string', description: '天气设置：clear / rain / snow / storm', example: 'clear' },
      { name: 'restricted_areas', type: 'array', description: '禁区坐标列表', example: '[{ "x1": 0, "y1": 0, "x2": 10, "y2": 10 }]' },
    ],
  },
];

export default function DocsPage() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <header className="sticky top-0 z-50 bg-zinc-900/80 backdrop-blur-lg border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <BookOpen className="w-7 h-7 text-emerald-500" />
              <h1 className="text-2xl font-bold text-zinc-100">参数文档</h1>
            </div>
            <Link href="/">
              <Button
                variant="ghost"
                className="text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                返回首页
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <p className="text-zinc-400 text-lg">
            以下是地图 JSON 文件中常用的参数说明，供地图制作者参考。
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
                          <th className="text-left px-4 py-3 text-sm font-medium text-zinc-400">参数名</th>
                          <th className="text-left px-4 py-3 text-sm font-medium text-zinc-400">类型</th>
                          <th className="text-left px-4 py-3 text-sm font-medium text-zinc-400">说明</th>
                          <th className="text-left px-4 py-3 text-sm font-medium text-zinc-400">示例值</th>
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
          <h3 className="text-lg font-semibold text-zinc-100 mb-3">JSON 文件格式示例</h3>
          <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-sm text-zinc-300 font-mono">
{`{
  "map_name": "峡谷争霸",
  "map_description": "一个充满挑战的峡谷地图",
  "world_size": 256,
  "seed": 12345,
  "biome_scale": 1.5,
  "water_level": 0.4,
  "spawn_point": { "x": 128, "y": 128 },
  "max_players": 8,
  "difficulty": "normal",
  "day_length": 600,
  "objectives": ["消灭所有敌人", "占领据点"],
  "time_limit": 300,
  "weather": "clear"
}`}
          </pre>
        </div>

        <div className="mt-8 text-center">
          <p className="text-sm text-zinc-500">
            此文档内容为示例，具体参数请参考游戏 MOD 的官方文档。
          </p>
        </div>
      </main>
    </div>
  );
}
