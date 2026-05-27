# API接口文档

<cite>
**本文档引用的文件**
- [app/api/upload/route.ts](file://app/api/upload/route.ts)
- [app/api/download[id]/route.ts](file://app/api/download[route.ts](file://app/api/download%5Bid%5D/route.ts))
- [app/api/admin/login/route.ts](file://app/api/admin/login/route.ts)
- [app/api/admin/maps/route.ts](file://app/api/admin/maps/route.ts)
- [app/api/admin/mod-versions/route.ts](file://app/api/admin/mod-versions/route.ts)
- [app/api/admin/settings/route.ts](file://app/api/admin/settings/route.ts)
- [app/api/admin/verify/route.ts](file://app/api/admin/verify/route.ts)
- [lib/auth-tokens.ts](file://lib/auth-tokens.ts)
- [lib/security.ts](file://lib/security.ts)
- [lib/rate-limiter.ts](file://lib/rate-limiter.ts)
- [lib/types.ts](file://lib/types.ts)
- [supabase/migrations/20260527102206_001_create_maps_table.sql](file://supabase/migrations/20260527102206_001_create_maps_table.sql)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考虑](#性能考虑)
8. [故障排除指南](#故障排除指南)
9. [结论](#结论)
10. [附录](#附录)

## 简介
本文件为 PEAK-MAP 项目的完整 API 接口文档，覆盖以下方面：
- 全部 RESTful API 端点：HTTP 方法、URL 模式、请求参数与响应格式
- 地图上传 API 的实现细节：文件上传处理、MIME 类型验证、存储策略
- 地图下载 API 的工作原理：下载计数更新与文件传输机制
- 管理员认证 API：JWT 风格令牌生成、验证与失效控制
- 地图管理 API 的 CRUD 实现：数据校验、权限控制与错误处理
- 完整的 API 使用示例：curl 命令与 JavaScript 客户端调用示例
- 错误代码说明、状态码含义与调试技巧

## 项目结构
后端采用 Next.js App Router 的 API 路由组织方式，按功能模块划分：
- 公共 API：上传、下载、管理员认证与管理
- 安全与工具：认证令牌、安全校验、速率限制
- 数据库迁移：Supabase 表结构与函数定义

```mermaid
graph TB
subgraph "公共API"
U["上传接口<br/>POST /api/upload"]
D["下载接口<br/>GET /api/download/[id]"]
end
subgraph "管理API"
L["登录接口<br/>POST /api/admin/login"]
V["令牌验证接口<br/>POST /api/admin/verify"]
M["地图管理接口<br/>PUT /api/admin/maps<br/>DELETE /api/admin/maps"]
MV["MOD版本管理接口<br/>POST/PUT/DELETE /api/admin/mod-versions"]
S["站点设置接口<br/>POST/PUT /api/admin/settings"]
end
subgraph "安全与工具"
AT["认证令牌<br/>生成/验证/存储"]
SEC["安全校验<br/>文件/输入/XSS"]
RL["速率限制<br/>上传/下载/登录"]
end
subgraph "数据层"
DB["Supabase 数据库"]
ST["Supabase 存储桶<br/>map-json / map-images"]
end
U --> SEC
U --> RL
U --> ST
U --> DB
D --> DB
D --> ST
L --> AT
L --> RL
V --> AT
M --> AT
MV --> AT
S --> AT
M --> DB
MV --> DB
S --> DB
```

图表来源
- [app/api/upload/route.ts:1-156](file://app/api/upload/route.ts#L1-L156)
- [app/api/download[route.ts](file://app/api/download%5Bid%5D/route.ts))
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)

章节来源
- [app/api/upload/route.ts:1-156](file://app/api/upload/route.ts#L1-L156)
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)

## 核心组件
- 认证令牌服务：生成、存储、验证短期令牌，支持过期清理
- 安全校验工具：输入与文件校验、XSS 检测、文件名安全化、存储路径生成
- 速率限制器：基于内存的 IP 维度限流，支持上传、下载、登录
- 数据模型：地图、MOD 版本、站点配置等类型定义
- 数据库与存储：Supabase 表结构、RLS 策略、RPC 函数

章节来源
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/types.ts:1-35](file://lib/types.ts#L1-L35)

## 架构总览
PEAK-MAP 后端通过 Next.js API 路由暴露 REST 接口，统一使用 JSON 响应；上传与下载均通过 Supabase 存储桶完成，元数据存入数据库表。管理端接口通过自定义令牌进行鉴权。

```mermaid
sequenceDiagram
participant C as "客户端"
participant API as "Next.js API 路由"
participant SEC as "安全校验"
participant RL as "速率限制"
participant ST as "Supabase 存储"
participant DB as "Supabase 数据库"
C->>API : "POST /api/upload"
API->>RL : "检查上传速率"
RL-->>API : "允许/拒绝"
API->>SEC : "校验元数据与文件"
SEC-->>API : "通过/拒绝"
API->>ST : "上传JSON到 map-json"
ST-->>API : "返回公开URL"
API->>ST : "可选上传图片到 map-images"
ST-->>API : "返回图片URL"
API->>DB : "插入地图元数据"
DB-->>API : "成功/失败"
API-->>C : "返回结果"
```

图表来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/security.ts:63-120](file://lib/security.ts#L63-L120)
- [lib/rate-limiter.ts:76-78](file://lib/rate-limiter.ts#L76-L78)

## 详细组件分析

### 上传接口（POST /api/upload）
- 功能概述：接收表单数据，校验元数据与文件类型，上传至 Supabase 存储桶，并写入数据库。
- 请求方式与URL：POST /api/upload
- 请求头：Content-Type: multipart/form-data
- 请求体字段：
  - name: 地图名称（必填）
  - author: 作者（必填）
  - mod_version: MOD 版本（必填）
  - description: 描述（可选）
  - json_file: JSON 文件（必填，.json，最大2MB，MIME允许 application/json 或 text/plain）
  - image_file: 封面图片（可选，最大1MB，允许 image/jpeg、image/png、image/gif、image/webp）
- 成功响应：包含 success 字段
- 失败响应：包含 error 字段，可能的状态码见“错误代码说明”
- 安全特性：
  - 速率限制：每分钟最多5次上传
  - 输入校验：字段长度与恶意内容检测
  - 文件校验：扩展名、MIME 类型、大小限制
  - 存储路径：随机唯一命名，避免冲突与路径穿越
- 速率限制与安全事件日志：触发时返回 429 并记录安全事件

章节来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/security.ts:63-120](file://lib/security.ts#L63-L120)
- [lib/rate-limiter.ts:76-78](file://lib/rate-limiter.ts#L76-L78)

### 下载接口（GET /api/download/[id]）
- 功能概述：根据地图 ID 增加下载计数，返回 JSON 文件的公开下载地址。
- 请求方式与URL：GET /api/download/[id]
- 路径参数：
  - id: 地图记录的 UUID
- 请求头：无特殊要求
- 成功响应：包含 json_file_url
- 失败响应：包含 error 字段，可能的状态码见“错误代码说明”
- 工作原理：
  - 调用数据库 RPC 函数 increment_downloads 原子性增加下载计数
  - 返回 Supabase 存储中的公开 JSON 文件 URL
- 速率限制：每分钟最多20次下载

章节来源
- [app/api/download[route.ts](file://app/api/download%5Bid%5D/route.ts))
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:86-95](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L86-L95)

### 管理员登录接口（POST /api/admin/login）
- 功能概述：管理员凭据校验，成功后发放短期令牌。
- 请求方式与URL：POST /api/admin/login
- 请求头：无特殊要求
- 请求体字段：
  - password: 管理员密码（来自环境变量 ADMIN_PASSWORD）
- 成功响应：包含 token
- 失败响应：包含 error 字段，可能的状态码见“错误代码说明”
- 安全特性：
  - 登录失败次数统计与临时封禁（连续5次失败锁定15分钟）
  - 速率限制：在封禁期间拒绝登录请求
  - 令牌有效期：24小时，自动清理过期令牌

章节来源
- [app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
- [lib/rate-limiter.ts:84-109](file://lib/rate-limiter.ts#L84-L109)
- [lib/auth-tokens.ts:9-37](file://lib/auth-tokens.ts#L9-L37)

### 令牌验证接口（POST /api/admin/verify）
- 功能概述：验证前端持有的令牌是否有效。
- 请求方式与URL：POST /api/admin/verify
- 请求体字段：
  - token: 待验证的令牌字符串
- 成功响应：valid=true
- 失败响应：valid=false 并包含错误信息
- 用途：客户端在每次管理端请求前先验证令牌有效性

章节来源
- [app/api/admin/verify/route.ts:4-32](file://app/api/admin/verify/route.ts#L4-L32)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

### 地图管理接口（PUT/DELETE /api/admin/maps）
- 功能概述：更新或删除地图元数据。
- 请求方式与URL：
  - PUT /api/admin/maps（更新）
  - DELETE /api/admin/maps（删除）
- 请求头：
  - Authorization: Bearer <token>
- 请求体（PUT）：
  - id: 地图ID（必填）
  - name/author/mod_version/description: 可更新字段
- 查询参数（DELETE）：
  - id: 地图ID（必填）
- 成功响应：包含 success 字段
- 失败响应：包含 error 字段，可能的状态码见“错误代码说明”
- 权限控制：Authorization 头必须提供有效令牌
- 数据校验：字段长度与恶意内容检测

章节来源
- [app/api/admin/maps/route.ts:26-96](file://app/api/admin/maps/route.ts#L26-L96)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)
- [lib/security.ts:29-61](file://lib/security.ts#L29-L61)

### MOD 版本管理接口（POST/PUT/DELETE /api/admin/mod-versions）
- 功能概述：新增、更新、删除 MOD 版本。
- 请求方式与URL：
  - POST /api/admin/mod-versions（新增）
  - PUT /api/admin/mod-versions（更新）
  - DELETE /api/admin/mod-versions（删除）
- 请求头：
  - Authorization: Bearer <token>
- 请求体（POST）：
  - version_name: 版本名称（必填）
- 请求体（PUT）：
  - id: 版本ID（必填）
  - version_name: 新版本名称（必填）
- 查询参数（DELETE）：
  - id: 版本ID（必填）
- 成功响应：包含 success 或 data
- 失败响应：包含 error 字段，可能的状态码见“错误代码说明”
- 权限控制：Authorization 头必须提供有效令牌
- 数据校验：重复性检查（新增时若重复返回 409）

章节来源
- [app/api/admin/mod-versions/route.ts:25-114](file://app/api/admin/mod-versions/route.ts#L25-L114)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)
- [lib/security.ts:16-18](file://lib/security.ts#L16-L18)

### 站点设置接口（POST/PUT /api/admin/settings）
- 功能概述：批量更新或单项更新站点配置。
- 请求方式与URL：
  - POST /api/admin/settings（批量更新）
  - PUT /api/admin/settings（单项更新）
- 请求头：
  - Authorization: Bearer <token>
- 请求体（POST）：
  - settings: 数组，每个元素包含 key/value
- 请求体（PUT）：
  - key: 配置键（必填）
  - value: 配置值（可选）
- 成功响应：包含 success 字段
- 失败响应：包含 error 字段，可能的状态码见“错误代码说明”
- 权限控制：Authorization 头必须提供有效令牌
- 数据校验：对每个值进行恶意内容检测

章节来源
- [app/api/admin/settings/route.ts:25-91](file://app/api/admin/settings/route.ts#L25-L91)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)
- [lib/security.ts:16-18](file://lib/security.ts#L16-L18)

## 依赖关系分析

```mermaid
classDiagram
class AuthTokens {
+generateToken() string
+storeToken(token) void
+verifyToken(token) boolean
+removeToken(token) void
}
class Security {
+validateJsonFile(name,type,size) Result
+validateImageFile(name,type,size) Result
+validateMapMetadata(fields) Result
+sanitizeFileName(name) string
+generateSafeStoragePath(name,prefix) string
+containsMaliciousContent(input) boolean
}
class RateLimiter {
+checkUploadRateLimit(ip) LimitResult
+checkDownloadRateLimit(ip) LimitResult
+checkLoginRateLimit(ip) LockResult
+recordLoginFailure(ip) void
+resetLoginFailures(ip) void
+logSecurityEvent(type,ip,detail) void
+getClientIP(request) string
}
class Types {
<<typedef>>
}
AuthTokens <.. RateLimiter : "令牌过期清理"
Security <.. UploadRoute : "文件/输入校验"
Security <.. DownloadRoute : "文件URL访问"
RateLimiter <.. UploadRoute : "上传限流"
RateLimiter <.. DownloadRoute : "下载限流"
AuthTokens <.. AdminRoutes : "鉴权"
Security <.. AdminRoutes : "输入校验"
Types <.. AdminRoutes : "数据模型"
```

图表来源
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/types.ts:1-35](file://lib/types.ts#L1-L35)

## 性能考虑
- 上传与下载限流：防止滥用与资源耗尽
- 存储桶使用：JSON 与图片分别存放于不同桶，便于 CDN 缓存与访问优化
- 数据库索引：为常用查询字段建立索引，提升搜索与排序性能
- 原子计数：通过 RPC 函数原子性增加下载计数，避免并发竞争条件
- 内存令牌存储：演示用途，生产环境建议使用 Redis 或数据库会话存储

## 故障排除指南
- 400 错误（请求格式或参数不合法）
  - 上传缺少必要字段或文件类型不符
  - 管理端请求缺少 Authorization 头或令牌无效
- 401 错误（未授权）
  - 管理端接口未提供有效令牌
  - 令牌已过期或被移除
- 405 错误（方法不允许）
  - 对写操作接口使用了 GET
- 409 错误（冲突）
  - MOD 版本重复创建
- 429 错误（请求过于频繁）
  - 触发上传/下载/登录限流
- 500 错误（服务器内部错误）
  - 存储上传失败、数据库写入异常、未知异常
- 调试技巧
  - 查看服务器控制台输出的 [SECURITY] 日志
  - 使用 curl 指定 -v 获取详细响应头
  - 在本地开发时检查环境变量是否正确设置

章节来源
- [app/api/upload/route.ts:20-27](file://app/api/upload/route.ts#L20-L27)
- [app/api/admin/login/route.ts:15-23](file://app/api/admin/login/route.ts#L15-L23)
- [app/api/admin/maps/route.ts:12-24](file://app/api/admin/maps/route.ts#L12-L24)
- [lib/rate-limiter.ts:113-130](file://lib/rate-limiter.ts#L113-L130)

## 结论
PEAK-MAP 的 API 设计遵循最小可用原则，结合速率限制、输入与文件校验、令牌鉴权与数据库 RLS 策略，确保上传、下载与管理流程的安全与稳定。建议在生产环境中替换内存令牌存储为持久化方案，并完善监控与告警机制。

## 附录

### API 使用示例

- 上传地图（multipart/form-data）
  - curl 示例：[app/api/upload/route.ts:30-38](file://app/api/upload/route.ts#L30-L38)
  - JavaScript 示例（FormData）：[app/api/upload/route.ts:30-38](file://app/api/upload/route.ts#L30-L38)

- 下载地图（获取 JSON 文件URL）
  - curl 示例：[app/api/download[route.ts](file://app/api/download%5Bid%5D/route.ts))
  - JavaScript 示例（fetch）：[app/api/download[route.ts](file://app/api/download%5Bid%5D/route.ts))

- 管理员登录
  - curl 示例：[app/api/admin/login/route.ts:25-26](file://app/api/admin/login/route.ts#L25-L26)
  - JavaScript 示例（fetch）：[app/api/admin/login/route.ts:25-26](file://app/api/admin/login/route.ts#L25-L26)

- 验证令牌
  - curl 示例：[app/api/admin/verify/route.ts:7-8](file://app/api/admin/verify/route.ts#L7-L8)
  - JavaScript 示例（fetch）：[app/api/admin/verify/route.ts:7-8](file://app/api/admin/verify/route.ts#L7-L8)

- 更新地图
  - curl 示例：[app/api/admin/maps/route.ts:35-36](file://app/api/admin/maps/route.ts#L35-L36)
  - JavaScript 示例（fetch + Authorization）：[app/api/admin/maps/route.ts:13-18](file://app/api/admin/maps/route.ts#L13-L18)

- 删除地图
  - curl 示例：[app/api/admin/maps/route.ts:77-78](file://app/api/admin/maps/route.ts#L77-L78)
  - JavaScript 示例（fetch + Authorization）：[app/api/admin/maps/route.ts:13-18](file://app/api/admin/maps/route.ts#L13-L18)

- 新增/更新/删除 MOD 版本
  - curl 示例：[app/api/admin/mod-versions/route.ts:33-46](file://app/api/admin/mod-versions/route.ts#L33-L46), [app/api/admin/mod-versions/route.ts:95-107](file://app/api/admin/mod-versions/route.ts#L95-L107), [app/api/admin/mod-versions/route.ts:70-78](file://app/api/admin/mod-versions/route.ts#L70-L78)
  - JavaScript 示例（fetch + Authorization）：[app/api/admin/mod-versions/route.ts:13-18](file://app/api/admin/mod-versions/route.ts#L13-L18)

- 更新站点设置（单项/批量）
  - curl 示例：[app/api/admin/settings/route.ts:33-46](file://app/api/admin/settings/route.ts#L33-L46), [app/api/admin/settings/route.ts:61-80](file://app/api/admin/settings/route.ts#L61-L80)
  - JavaScript 示例（fetch + Authorization）：[app/api/admin/settings/route.ts:13-18](file://app/api/admin/settings/route.ts#L13-L18)

### 错误代码说明
- 400：请求参数缺失或非法、文件类型/大小不合规、输入包含恶意内容
- 401：未提供有效令牌、令牌无效或已过期
- 405：方法不允许（如对写操作使用 GET）
- 409：资源冲突（如 MOD 版本重复）
- 429：触发速率限制（上传/下载/登录）
- 500：服务器内部错误（存储上传失败、数据库写入异常）

### 数据模型与数据库结构
- 地图表（maps）：包含名称、作者、MOD 版本、描述、JSON 文件URL、封面图片URL、下载计数、创建时间等字段，并启用 RLS 策略
- MOD 版本表（mod_versions）：包含版本名称与创建时间，唯一约束
- 站点配置表（site_config）：键值对配置，主键为 key
- RPC 函数：increment_downloads（原子性增加下载计数）

章节来源
- [lib/types.ts:1-35](file://lib/types.ts#L1-L35)
- [supabase/migrations/20260527102206_001_create_maps_table.sql:22-32](file://supabase/migrations/20260527102206_001_create_maps_table.sql#L22-L32)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:22-27](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L22-L27)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:52-57](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L52-L57)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:86-95](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L86-L95)