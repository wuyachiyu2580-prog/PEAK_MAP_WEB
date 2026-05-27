# MOD版本管理

<cite>
**本文档引用的文件**
- [app/admin/mod-versions/page.tsx](file://app/admin/mod-versions/page.tsx)
- [app/api/admin/mod-versions/route.ts](file://app/api/admin/mod-versions/route.ts)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql)
- [lib/supabase.ts](file://lib/supabase.ts)
- [lib/types.ts](file://lib/types.ts)
- [lib/auth-tokens.ts](file://lib/auth-tokens.ts)
- [lib/security.ts](file://lib/security.ts)
- [lib/rate-limiter.ts](file://lib/rate-limiter.ts)
- [components/AdminLayout.tsx](file://components/AdminLayout.tsx)
- [contexts/AuthContext.tsx](file://contexts/AuthContext.tsx)
- [app/api/admin/login/route.ts](file://app/api/admin/login/route.ts)
- [app/api/admin/verify/route.ts](file://app/api/admin/verify/route.ts)
- [package.json](file://package.json)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构概览](#架构概览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考虑](#性能考虑)
8. [故障排除指南](#故障排除指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介

PEAK-MAP的MOD版本管理系统是一个基于Next.js和Supabase构建的现代化版本管理解决方案。该系统专门用于管理游戏MOD版本信息，提供完整的版本生命周期管理功能，包括版本创建、更新、删除和查询等操作。

系统采用前后端分离架构，前端使用React客户端组件，后端使用Next.js API路由处理业务逻辑。通过Supabase提供数据库存储和实时功能支持，实现了高效的数据管理和版本控制。

## 项目结构

项目采用模块化组织方式，主要分为以下几个核心部分：

```mermaid
graph TB
subgraph "前端应用"
A[app/] --> B[admin/]
A --> C[api/]
A --> D[components/]
A --> E[contexts/]
A --> F[hooks/]
A --> G[layout.tsx]
A --> H[page.tsx]
B --> I[mod-versions/]
B --> J[settings/]
B --> K[EditMapModal.tsx]
C --> L[admin/]
C --> M[download[...]/]
C --> N[upload/]
L --> O[login/]
L --> P[maps/]
L --> Q[mod-versions/]
L --> R[settings/]
L --> S[verify/]
end
subgraph "后端服务"
T[supabase/] --> U[migrations/]
T --> V[functions/]
T --> W[storage/]
end
subgraph "工具库"
X[lib/] --> Y[auth-tokens.ts]
X --> Z[security.ts]
X --> AA[rate-limiter.ts]
X --> BB[supabase.ts]
X --> CC[types.ts]
X --> DD[utils.ts]
end
subgraph "配置文件"
EE[.eslintrc.json]
FF[.gitignore]
GG[components.json]
HH[next.config.js]
II[package.json]
JJ[tailwind.config.ts]
KK[tsconfig.json]
end
```

**图表来源**
- [package.json:1-75](file://package.json#L1-L75)
- [app/admin/mod-versions/page.tsx:1-307](file://app/admin/mod-versions/page.tsx#L1-L307)

**章节来源**
- [package.json:1-75](file://package.json#L1-L75)

## 核心组件

### 数据模型设计

系统的核心数据模型围绕MOD版本管理展开，主要包含以下关键实体：

```mermaid
erDiagram
MOD_VERSIONS {
uuid id PK
text version_name UK
timestamptz created_at
}
SITE_CONFIG {
text key PK
text value
text description
}
MAPS {
uuid id PK
text name
text author
text mod_version
text description
text json_file_url
text image_url
integer downloads
timestamptz created_at
}
MOD_VERSIONS ||--o{ MAPS : "references"
```

**图表来源**
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:22-57](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L22-L57)

### 类型定义

系统使用TypeScript定义了严格的数据类型，确保类型安全：

- **ModVersion**: 版本管理实体，包含唯一标识、版本名称和创建时间
- **Map**: 地图实体，包含地图基本信息和MOD版本关联
- **SiteConfig**: 站点配置实体，支持键值对配置管理

**章节来源**
- [lib/types.ts:22-32](file://lib/types.ts#L22-L32)

## 架构概览

系统采用分层架构设计，实现了清晰的关注点分离：

```mermaid
graph TB
subgraph "表现层"
A[MOD版本管理页面]
B[管理员布局]
C[认证上下文]
end
subgraph "业务逻辑层"
D[版本管理API]
E[认证服务]
F[安全验证]
G[速率限制]
end
subgraph "数据访问层"
H[Supabase客户端]
I[数据库连接]
J[SQL迁移]
end
subgraph "外部服务"
K[Supabase数据库]
L[存储桶]
M[实时功能]
end
A --> D
B --> C
C --> E
D --> F
D --> G
D --> H
H --> I
I --> K
K --> L
K --> M
```

**图表来源**
- [app/admin/mod-versions/page.tsx:40-70](file://app/admin/mod-versions/page.tsx#L40-L70)
- [app/api/admin/mod-versions/route.ts:25-59](file://app/api/admin/mod-versions/route.ts#L25-L59)

## 详细组件分析

### MOD版本管理界面

MOD版本管理界面是系统的核心用户交互组件，提供了完整的版本管理功能：

#### 界面组件结构

```mermaid
classDiagram
class ModVersionsPage {
+useState versions
+useState loading
+useState dialogOpen
+useState editingVersion
+useState versionName
+useState saving
+useState deleteVersion
+fetchVersions() void
+openAddDialog() void
+openEditDialog(version) void
+handleSave(event) void
+handleDelete() void
}
class AdminLayout {
+useAuth() AuthContext
+navItems array
+handleLogin(event) void
+handleLogout() void
}
class AuthContext {
+isAuthenticated boolean
+isLoading boolean
+token string
+login(password) Promise
+logout() void
}
ModVersionsPage --> AdminLayout : "使用"
AdminLayout --> AuthContext : "依赖"
```

**图表来源**
- [app/admin/mod-versions/page.tsx:40-307](file://app/admin/mod-versions/page.tsx#L40-L307)
- [components/AdminLayout.tsx:31-167](file://components/AdminLayout.tsx#L31-L167)
- [contexts/AuthContext.tsx:17-95](file://contexts/AuthContext.tsx#L17-L95)

#### 版本列表展示功能

界面实现了响应式的版本列表展示，支持以下特性：
- 实时数据加载和显示
- 加载状态指示器
- 空状态处理
- 时间格式化显示
- 操作按钮组

#### 版本详情查看机制

系统提供了版本详情的查看和编辑功能：
- 支持添加新版本
- 支持编辑现有版本
- 支持删除版本操作
- 响应式对话框界面

**章节来源**
- [app/admin/mod-versions/page.tsx:161-307](file://app/admin/mod-versions/page.tsx#L161-L307)

### 版本管理API

版本管理API提供了RESTful接口，支持完整的CRUD操作：

#### API端点设计

```mermaid
sequenceDiagram
participant Client as "客户端"
participant API as "版本管理API"
participant Auth as "认证服务"
participant DB as "Supabase数据库"
Client->>API : POST /api/admin/mod-versions
API->>Auth : 验证管理员令牌
Auth-->>API : 令牌验证结果
API->>DB : 插入新版本记录
DB-->>API : 返回插入结果
API-->>Client : 返回创建状态
Client->>API : PUT /api/admin/mod-versions
API->>Auth : 验证管理员令牌
Auth-->>API : 令牌验证结果
API->>DB : 更新版本记录
DB-->>API : 返回更新结果
API-->>Client : 返回更新状态
Client->>API : DELETE /api/admin/mod-versions?id={id}
API->>Auth : 验证管理员令牌
Auth-->>API : 令牌验证结果
API->>DB : 删除版本记录
DB-->>API : 返回删除结果
API-->>Client : 返回删除状态
```

**图表来源**
- [app/api/admin/mod-versions/route.ts:25-115](file://app/api/admin/mod-versions/route.ts#L25-L115)

#### 认证和安全机制

API实现了多层安全防护：
- Bearer令牌认证
- 输入内容安全检查
- SQL注入防护
- 跨站脚本攻击防护

**章节来源**
- [app/api/admin/mod-versions/route.ts:11-23](file://app/api/admin/mod-versions/route.ts#L11-L23)

### 数据库设计

系统使用PostgreSQL作为数据存储，通过Supabase提供管理功能：

#### 表结构设计

```mermaid
erDiagram
MOD_VERSIONS {
uuid id PK
text version_name UK
timestamptz created_at
}
SITE_CONFIG {
text key PK
text value
text description
}
MOD_VERSIONS {
uuid id PK
text version_name UK
timestamptz created_at
}
MOD_VERSIONS ||--o{ MAPS : "references"
```

**图表来源**
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:22-57](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L22-L57)

#### 安全策略

数据库实现了行级安全策略：
- 公共读取权限
- 写入权限受前端令牌保护
- 自动时间戳管理
- 唯一约束保证数据完整性

**章节来源**
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:29-50](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L29-L50)

### 认证和授权系统

系统实现了基于令牌的认证机制：

#### 认证流程

```mermaid
flowchart TD
A[用户提交密码] --> B{密码验证}
B --> |正确| C[生成随机令牌]
B --> |错误| D[记录失败尝试]
C --> E[存储令牌到内存]
E --> F[返回令牌给客户端]
D --> G[检查登录锁定期限]
G --> |未到期| H[拒绝登录请求]
G --> |已到期| A
```

**图表来源**
- [app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
- [lib/auth-tokens.ts:9-42](file://lib/auth-tokens.ts#L9-L42)

#### 令牌管理

- 24小时有效期
- 内存存储（开发环境）
- 自动清理过期令牌
- 客户端本地存储

**章节来源**
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)

## 依赖关系分析

系统依赖关系清晰，各模块职责明确：

```mermaid
graph LR
subgraph "前端依赖"
A[react@18.2.0]
B[next@13.5.1]
C[lucide-react@0.446.0]
D[date-fns@3.6.0]
E[sonner@1.5.0]
end
subgraph "后端依赖"
F[@supabase/supabase-js@2.58.0]
G[typescript@5.2.2]
H[eslint@8.49.0]
end
subgraph "UI组件库"
I[@radix-ui/react-*]
J[recharts@2.12.7]
K[tailwindcss@3.3.3]
end
subgraph "构建工具"
L[webpack]
M[postcss]
N[swc]
end
```

**图表来源**
- [package.json:12-72](file://package.json#L12-L72)

### 外部依赖

系统主要依赖以下外部服务：
- **Supabase**: 提供数据库、存储和实时功能
- **Next.js**: 提供React框架和API路由功能
- **Tailwind CSS**: 提供样式框架
- **Radix UI**: 提供无障碍UI组件

**章节来源**
- [package.json:12-72](file://package.json#L12-L72)

## 性能考虑

系统在设计时充分考虑了性能优化：

### 缓存策略

- **内存缓存**: 使用内存存储令牌，减少数据库查询
- **客户端缓存**: 使用sessionStorage存储认证令牌
- **CDN加速**: Supabase存储桶提供全球CDN加速

### 数据库优化

- **索引优化**: 在版本名称上建立唯一索引
- **查询优化**: 使用单表查询避免复杂联接
- **连接池**: Supabase自动管理连接池

### 前端性能

- **懒加载**: 组件按需加载
- **代码分割**: 动态导入减少初始包大小
- **虚拟滚动**: 大数据集的优化显示

## 故障排除指南

### 常见问题及解决方案

#### 认证问题

| 问题 | 可能原因 | 解决方案 |
|------|----------|----------|
| 401 未授权 | 令牌无效或过期 | 清除浏览器缓存重新登录 |
| 403 禁止访问 | 权限不足 | 检查管理员密码配置 |
| 429 请求过多 | 速率限制触发 | 等待冷却时间或联系管理员 |

#### 数据库问题

| 问题 | 可能原因 | 解决方案 |
|------|----------|----------|
| 409 冲突 | 版本名称重复 | 修改版本名称为唯一值 |
| 500 服务器错误 | 数据库连接失败 | 检查Supabase连接配置 |
| 查询超时 | 数据量过大 | 优化查询条件或增加索引 |

#### 前端问题

| 问题 | 可能原因 | 解决方案 |
|------|----------|----------|
| 页面空白 | 令牌验证失败 | 检查会话存储和令牌状态 |
| API调用失败 | CORS配置问题 | 检查代理配置和CORS头 |
| UI渲染异常 | 组件状态不一致 | 刷新页面或清除缓存 |

**章节来源**
- [app/api/admin/mod-versions/route.ts:48-58](file://app/api/admin/mod-versions/route.ts#L48-L58)
- [lib/rate-limiter.ts:113-143](file://lib/rate-limiter.ts#L113-L143)

## 结论

PEAK-MAP的MOD版本管理系统是一个设计精良、功能完整的版本管理解决方案。系统采用了现代化的技术栈，实现了良好的安全性、可扩展性和用户体验。

### 主要优势

1. **安全性**: 多层安全防护，包括令牌认证、输入验证和速率限制
2. **易用性**: 直观的用户界面和流畅的操作体验
3. **可扩展性**: 模块化设计支持功能扩展和定制
4. **可靠性**: 完善的错误处理和故障恢复机制

### 技术亮点

- 基于Next.js的现代Web应用架构
- Supabase提供的全栈开发体验
- TypeScript确保类型安全
- Tailwind CSS提供灵活的样式定制

## 附录

### API参考文档

#### 版本管理API

| 方法 | 端点 | 描述 | 请求体 | 响应码 |
|------|------|------|--------|--------|
| POST | `/api/admin/mod-versions` | 创建新版本 | `{ version_name: string }` | 200/400/401/409/500 |
| PUT | `/api/admin/mod-versions` | 更新版本 | `{ id: string, version_name: string }` | 200/400/401/500 |
| DELETE | `/api/admin/mod-versions?id={id}` | 删除版本 | 无 | 200/400/401/500 |

#### 认证API

| 方法 | 端点 | 描述 | 请求体 | 响应码 |
|------|------|------|--------|--------|
| POST | `/api/admin/login` | 管理员登录 | `{ password: string }` | 200/400/401/429/500 |
| POST | `/api/admin/verify` | 验证令牌 | `{ token: string }` | 200/400/401 |

### 最佳实践建议

#### 版本命名约定

1. **语义化版本控制**: 使用主版本.次版本.修订号格式
2. **描述性命名**: 版本名称应反映功能变更
3. **一致性**: 保持命名风格在整个系统中一致

#### 发布周期管理

1. **测试流程**: 在生产发布前进行充分测试
2. **回滚准备**: 始终准备回滚方案
3. **变更日志**: 维护详细的版本变更记录

#### 向后兼容性维护

1. **API稳定性**: 保持API接口的向后兼容
2. **数据迁移**: 提供数据迁移脚本
3. **渐进式更新**: 采用渐进式更新策略