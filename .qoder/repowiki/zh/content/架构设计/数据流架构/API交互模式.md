# API交互模式

<cite>
**本文引用的文件**
- [app/api/upload/route.ts](file://app/api/upload/route.ts)
- [app/api/download[id]/route.ts](file://app/api/download[id]/route.ts)
- [app/api/admin/login/route.ts](file://app/api/admin/login/route.ts)
- [app/api/admin/maps/route.ts](file://app/api/admin/maps/route.ts)
- [app/api/admin/mod-versions/route.ts](file://app/api/admin/mod-versions/route.ts)
- [app/api/admin/settings/route.ts](file://app/api/admin/settings/route.ts)
- [app/api/admin/verify/route.ts](file://app/api/admin/verify/route.ts)
- [lib/auth-tokens.ts](file://lib/auth-tokens.ts)
- [lib/rate-limiter.ts](file://lib/rate-limiter.ts)
- [lib/security.ts](file://lib/security.ts)
- [lib/supabase.ts](file://lib/supabase.ts)
- [lib/types.ts](file://lib/types.ts)
- [next.config.js](file://next.config.js)
- [package.json](file://package.json)
- [netlify.toml](file://netlify.toml)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考量](#性能考量)
8. [故障排查指南](#故障排查指南)
9. [结论](#结论)
10. [附录：API调用示例与最佳实践](#附录api调用示例与最佳实践)

## 简介
本文件系统性梳理 PEAK-MAP 项目的 API 交互模式，聚焦 Next.js App Router 的 API 路由设计与实现，覆盖以下主题：
- 路由参数处理、请求体解析与响应格式化
- API 端点组织结构（上传、下载、管理员认证与管理）
- HTTP 方法语义化使用（GET/POST/PUT/DELETE）
- 错误处理机制（状态码与错误信息格式）
- 安全考虑（CORS/头部防护、速率限制、输入校验、令牌鉴权）
- 典型调用示例与最佳实践

## 项目结构
PEAK-MAP 的 API 路由采用 App Router 的约定式文件结构，按功能域划分在 app/api 下：
- 通用上传接口：app/api/upload/route.ts
- 按 ID 下载接口：app/api/download[id]/route.ts
- 管理员认证与管理：
  - 登录：app/api/admin/login/route.ts
  - 地图管理（更新/删除）：app/api/admin/maps/route.ts
  - MOD 版本管理（增删改）：app/api/admin/mod-versions/route.ts
  - 站点设置管理（单个/批量）：app/api/admin/settings/route.ts
  - 令牌校验：app/api/admin/verify/route.ts

```mermaid
graph TB
subgraph "客户端"
C["浏览器/应用"]
end
subgraph "Next.js 应用"
U["上传接口<br/>app/api/upload/route.ts"]
D["下载接口<br/>app/api/download[id]/route.ts"]
subgraph "管理员接口"
L["登录<br/>app/api/admin/login/route.ts"]
M["地图管理<br/>app/api/admin/maps/route.ts"]
V["版本管理<br/>app/api/admin/mod-versions/route.ts"]
S["站点设置<br/>app/api/admin/settings/route.ts"]
VER["令牌校验<br/>app/api/admin/verify/route.ts"]
end
end
subgraph "后端服务"
SUP["Supabase 存储/数据库"]
end
C --> U
C --> D
C --> L
C --> M
C --> V
C --> S
C --> VER
U --> SUP
D --> SUP
L --> SUP
M --> SUP
V --> SUP
S --> SUP
VER --> SUP
```

图表来源
- [app/api/upload/route.ts:1-156](file://app/api/upload/route.ts#L1-L156)
- [app/api/download[id]/route.ts](file://app/api/download[id]/route.ts)
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)

章节来源
- [app/api/upload/route.ts:1-156](file://app/api/upload/route.ts#L1-L156)
- [app/api/download[id]/route.ts](file://app/api/download[id]/route.ts)
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)

## 核心组件
- 速率限制与安全事件日志：lib/rate-limiter.ts 提供上传/下载/登录的限流与安全事件记录，并从请求头提取真实 IP。
- 输入与文件安全：lib/security.ts 提供恶意内容检测、输入清理、文件类型与大小校验、存储路径生成与文件名清洗。
- 管理员认证：lib/auth-tokens.ts 提供令牌生成、存储与校验（内存 Map，24 小时过期）。
- Supabase 客户端：lib/supabase.ts 统一创建 Supabase 客户端，供各路由复用。

章节来源
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)

## 架构总览
下图展示 API 请求在系统中的流转与关键安全控制点：

```mermaid
sequenceDiagram
participant Client as "客户端"
participant Router as "Next.js 路由处理器"
participant Sec as "安全模块<br/>rate-limiter/security"
participant Auth as "认证模块<br/>auth-tokens"
participant DB as "Supabase"
Client->>Router : "HTTP 请求"
Router->>Sec : "速率限制/安全事件记录"
alt 需要管理员权限
Router->>Auth : "校验 Bearer 令牌"
Auth-->>Router : "通过/失败"
end
Router->>DB : "读写数据库/存储"
DB-->>Router : "结果/错误"
Router-->>Client : "JSON 响应状态码"
```

图表来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [app/api/admin/maps/route.ts:26-96](file://app/api/admin/maps/route.ts#L26-L96)
- [app/api/admin/mod-versions/route.ts:25-114](file://app/api/admin/mod-versions/route.ts#L25-L114)
- [app/api/admin/settings/route.ts:25-86](file://app/api/admin/settings/route.ts#L25-L86)
- [lib/rate-limiter.ts:76-109](file://lib/rate-limiter.ts#L76-L109)
- [lib/security.ts:63-120](file://lib/security.ts#L63-L120)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

## 详细组件分析

### 上传接口（POST /api/upload）
- 路由参数：无路径参数；表单数据 multipart/form-data。
- 请求体解析：使用 request.formData() 获取字段与文件。
- 关键流程：
  1) 速率限制检查（上传）。
  2) 解析并校验元数据（名称、作者、MOD 版本、描述），进行 XSS 检测与长度限制。
  3) 校验 JSON 文件（扩展名、MIME、大小）。
  4) 可选图片文件校验（扩展名、MIME、大小、禁止 SVG）。
  5) 写入 Supabase Storage（JSON 与图片），生成公开访问链接。
  6) 插入数据库 maps 表记录。
  7) 返回统一 JSON 响应。
- HTTP 方法语义：仅允许 POST，其他方法返回 405。
- 错误处理：400（参数/校验错误）、429（频率过高）、500（内部错误）。
- 安全要点：XSS 过滤、文件类型白名单、禁止 SVG、安全存储路径、速率限制。

```mermaid
sequenceDiagram
participant Client as "客户端"
participant Upload as "上传路由"
participant RL as "速率限制"
participant Sec as "安全校验"
participant Store as "Supabase 存储"
participant DB as "Supabase 数据库"
Client->>Upload : "POST /api/upload (multipart)"
Upload->>RL : "checkUploadRateLimit()"
RL-->>Upload : "允许/拒绝"
Upload->>Sec : "validateMapMetadata/validateJsonFile/validateImageFile"
Sec-->>Upload : "校验结果"
Upload->>Store : "upload(JSON)"
Store-->>Upload : "publicUrl 或错误"
alt 图片存在且有效
Upload->>Store : "upload(图片)"
Store-->>Upload : "publicUrl 或忽略"
end
Upload->>DB : "insert(maps)"
DB-->>Upload : "成功/错误"
Upload-->>Client : "{success|error}"
```

图表来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/rate-limiter.ts:76-78](file://lib/rate-limiter.ts#L76-L78)
- [lib/security.ts:29-61](file://lib/security.ts#L29-L61)
- [lib/security.ts:71-92](file://lib/security.ts#L71-L92)
- [lib/security.ts:94-120](file://lib/security.ts#L94-L120)

章节来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/rate-limiter.ts:76-78](file://lib/rate-limiter.ts#L76-L78)
- [lib/security.ts:29-61](file://lib/security.ts#L29-L61)
- [lib/security.ts:71-92](file://lib/security.ts#L71-L92)
- [lib/security.ts:94-120](file://lib/security.ts#L94-L120)

### 下载接口（GET /api/download/[id]）
- 路由参数：路径参数 [id]。
- 处理逻辑：从 Supabase Storage 获取公开链接并重定向到对象存储地址。
- HTTP 方法语义：仅允许 GET，其他方法返回 405。
- 错误处理：400（缺少/非法 ID）、429（频率过高）、500（内部错误）。
- 安全要点：速率限制、Referer/Origin 白名单（可选）。

```mermaid
sequenceDiagram
participant Client as "客户端"
participant Download as "下载路由"
participant RL as "速率限制"
participant Store as "Supabase 存储"
Client->>Download : "GET /api/download/ : id"
Download->>RL : "checkDownloadRateLimit()"
RL-->>Download : "允许/拒绝"
Download->>Store : "getPublicUrl(id)"
Store-->>Download : "publicUrl"
Download-->>Client : "302/404/错误"
```

图表来源
- [app/api/download[id]/route.ts](file://app/api/download[id]/route.ts)
- [lib/rate-limiter.ts:80-82](file://lib/rate-limiter.ts#L80-L82)

章节来源
- [app/api/download[id]/route.ts](file://app/api/download[id]/route.ts)
- [lib/rate-limiter.ts:80-82](file://lib/rate-limiter.ts#L80-L82)

### 管理员登录（POST /api/admin/login）
- 请求体：JSON，包含 password 字段。
- 流程：检查登录锁（失败次数过多临时锁定），比对 ADMIN_PASSWORD，成功则生成并存储令牌。
- 安全要点：登录失败计数与锁定、速率限制、错误信息不泄露细节。
- 响应：成功返回 token，失败返回 401/429/500。

```mermaid
sequenceDiagram
participant Client as "客户端"
participant Login as "登录路由"
participant RL as "登录限流"
participant Env as "环境变量"
Client->>Login : "POST /api/admin/login {password}"
Login->>RL : "checkLoginRateLimit()"
RL-->>Login : "允许/锁定"
Login->>Env : "读取 ADMIN_PASSWORD"
Env-->>Login : "密码"
Login-->>Client : "{token}|{error : 401/429/500}"
```

图表来源
- [app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
- [lib/rate-limiter.ts:84-105](file://lib/rate-limiter.ts#L84-L105)

章节来源
- [app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
- [lib/rate-limiter.ts:84-105](file://lib/rate-limiter.ts#L84-L105)

### 地图管理（PUT/DELETE /api/admin/maps）
- PUT 更新地图元数据：需要 Bearer 令牌，校验字段并更新数据库。
- DELETE 删除地图：需要 Bearer 令牌，通过查询参数 id 删除。
- 安全要点：鉴权中间件、XSS 检测、错误码 400/401/500。

```mermaid
sequenceDiagram
participant Client as "客户端"
participant Maps as "地图路由"
participant Auth as "令牌校验"
participant DB as "Supabase 数据库"
Client->>Maps : "PUT/DELETE /api/admin/maps"
Maps->>Auth : "verifyToken(Authorization)"
Auth-->>Maps : "通过/失败"
alt 成功
Maps->>DB : "update/delete by id"
DB-->>Maps : "成功/错误"
Maps-->>Client : "{success}|{error}"
else 失败
Maps-->>Client : "401"
end
```

图表来源
- [app/api/admin/maps/route.ts:26-96](file://app/api/admin/maps/route.ts#L26-L96)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

章节来源
- [app/api/admin/maps/route.ts:26-96](file://app/api/admin/maps/route.ts#L26-L96)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

### MOD 版本管理（POST/PUT/DELETE /api/admin/mod-versions）
- POST 创建版本：校验版本名称非空与安全，插入并返回新记录。
- PUT 更新版本：校验字段与安全，按 id 更新。
- DELETE 删除版本：按 id 删除。
- 安全要点：鉴权、XSS 检测、重复键处理（409）。

```mermaid
flowchart TD
Start(["请求进入"]) --> Auth["校验 Bearer 令牌"]
Auth --> |失败| R401["返回 401"]
Auth --> |成功| Parse["解析请求体/查询参数"]
Parse --> Validate["校验字段与安全"]
Validate --> |失败| R400["返回 400"]
Validate --> |成功| DB["执行数据库操作"]
DB --> Dup{"唯一约束冲突?"}
Dup --> |是| R409["返回 409"]
Dup --> |否| Done["返回 {success}"]
```

图表来源
- [app/api/admin/mod-versions/route.ts:25-114](file://app/api/admin/mod-versions/route.ts#L25-L114)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)
- [lib/security.ts:16-18](file://lib/security.ts#L16-L18)

章节来源
- [app/api/admin/mod-versions/route.ts:25-114](file://app/api/admin/mod-versions/route.ts#L25-L114)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)
- [lib/security.ts:16-18](file://lib/security.ts#L16-L18)

### 站点设置管理（PUT/POST /api/admin/settings）
- PUT 单个设置：upsert（按 key 冲突），支持空值清理。
- POST 批量设置：数组校验与逐条 upsert。
- 安全要点：鉴权、XSS 检测、批量校验。

```mermaid
sequenceDiagram
participant Client as "客户端"
participant Settings as "设置路由"
participant Auth as "令牌校验"
participant DB as "Supabase 数据库"
Client->>Settings : "PUT/POST /api/admin/settings"
Settings->>Auth : "verifyToken(Authorization)"
Auth-->>Settings : "通过/失败"
alt 成功
Settings->>DB : "upsert 或批量 upsert"
DB-->>Settings : "成功/错误"
Settings-->>Client : "{success}|{error}"
else 失败
Settings-->>Client : "401"
end
```

图表来源
- [app/api/admin/settings/route.ts:25-86](file://app/api/admin/settings/route.ts#L25-L86)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

章节来源
- [app/api/admin/settings/route.ts:25-86](file://app/api/admin/settings/route.ts#L25-L86)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

### 令牌校验（POST /api/admin/verify）
- 请求体：JSON，包含 token。
- 流程：校验 token 是否存在、是否有效（未过期）。
- 响应：{ valid }，必要时包含错误信息与 401。

```mermaid
sequenceDiagram
participant Client as "客户端"
participant Verify as "校验路由"
participant Auth as "令牌校验"
Client->>Verify : "POST /api/admin/verify {token}"
Verify->>Auth : "verifyToken(token)"
Auth-->>Verify : "true/false"
Verify-->>Client : "{valid}|{error : 400/401}"
```

图表来源
- [app/api/admin/verify/route.ts:4-32](file://app/api/admin/verify/route.ts#L4-L32)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

章节来源
- [app/api/admin/verify/route.ts:4-32](file://app/api/admin/verify/route.ts#L4-L32)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

## 依赖关系分析
- 路由层依赖安全与认证模块：
  - 上传/下载使用速率限制与文件安全工具。
  - 管理员接口统一使用令牌校验。
- Supabase 客户端集中初始化，避免重复创建。
- 类型定义集中在 lib/types.ts，便于前后端一致性。

```mermaid
graph LR
Upload["上传路由"] --> RL["速率限制"]
Upload --> SEC["安全工具"]
Download["下载路由"] --> RL
AdminLogin["管理员登录"] --> RL
AdminLogin --> ENV["环境变量"]
AdminMaps["地图管理"] --> AUTH["令牌校验"]
AdminMods["版本管理"] --> AUTH
AdminSettings["站点设置"] --> AUTH
AdminVerify["令牌校验"] --> AUTH
Upload --> SUP["Supabase"]
Download --> SUP
AdminMaps --> SUP
AdminMods --> SUP
AdminSettings --> SUP
AdminVerify --> SUP
```

图表来源
- [app/api/upload/route.ts:1-156](file://app/api/upload/route.ts#L1-L156)
- [app/api/download[id]/route.ts](file://app/api/download[id]/route.ts)
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)

章节来源
- [lib/types.ts:1-35](file://lib/types.ts#L1-L35)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)

## 性能考量
- 速率限制：
  - 上传/下载/登录分别有独立窗口与上限，防止滥用。
  - 定期清理过期时间戳，避免内存膨胀。
- 存储与网络：
  - 使用 Supabase 对象存储的公开链接，减少应用服务器带宽压力。
- 认证：
  - 令牌基于内存 Map，适合演示场景；生产建议迁移到 Redis 或数据库会话存储以支持多实例与持久化。
- 日志与可观测：
  - 安全事件统一记录，便于审计与告警。

章节来源
- [lib/rate-limiter.ts:18-26](file://lib/rate-limiter.ts#L18-L26)
- [lib/rate-limiter.ts:40-51](file://lib/rate-limiter.ts#L40-L51)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)

## 故障排查指南
- 400 错误（请求格式/校验失败）：
  - 检查请求体字段是否完整、类型正确。
  - 确认文件扩展名、MIME 类型与大小符合要求。
- 401 错误（未授权）：
  - 确认 Authorization 头是否为 Bearer 令牌。
  - 确认令牌未过期且存在于存储中。
- 409 错误（唯一约束冲突）：
  - 版本名称重复，需修改后重试。
- 429 错误（频率过高）：
  - 等待冷却时间或降低请求频率。
- 500 错误（内部错误）：
  - 查看服务器日志与安全事件日志，定位具体环节（存储上传、数据库写入）。

章节来源
- [app/api/upload/route.ts:47-50](file://app/api/upload/route.ts#L47-L50)
- [app/api/admin/mod-versions/route.ts:48-53](file://app/api/admin/mod-versions/route.ts#L48-L53)
- [lib/rate-limiter.ts:123-130](file://lib/rate-limiter.ts#L123-L130)

## 结论
PEAK-MAP 的 API 设计遵循 Next.js App Router 的约定式路由，围绕“安全优先、清晰分层”的原则构建：
- 明确的 HTTP 方法语义与错误码规范；
- 严格的输入与文件安全校验；
- 基于令牌的管理员鉴权与速率限制；
- 通过 Supabase 实现稳定的存储与数据库能力。

建议在生产环境中进一步完善：
- 管理员认证持久化（Redis/数据库会话）；
- 更细粒度的 CORS 与 Referer 校验；
- 异常监控与链路追踪；
- 对象存储签名直传与 CDN 加速。

## 附录：API调用示例与最佳实践

### 通用响应格式
- 成功：返回 { success: true, ... } 或 { token } 等业务字段。
- 失败：返回 { error: string, resetIn?: number }，并附带合适的 HTTP 状态码。

章节来源
- [app/api/upload/route.ts:23-26](file://app/api/upload/route.ts#L23-L26)
- [app/api/admin/login/route.ts:19-22](file://app/api/admin/login/route.ts#L19-L22)
- [app/api/admin/mod-versions/route.ts:49-51](file://app/api/admin/mod-versions/route.ts#L49-L51)

### 最佳实践
- 请求体解析：
  - 使用 request.json() 解析 JSON；使用 request.formData() 解析 multipart 表单。
- 路由参数：
  - 下载接口使用路径参数 [id]；删除类操作可通过查询参数传递 id。
- 安全：
  - 始终进行 XSS 检测与长度限制；严格限制文件类型与大小；禁止 SVG。
  - 管理员接口必须携带 Bearer 令牌。
- 错误处理：
  - 明确区分 400/401/409/429/500，返回一致的错误结构。
- 性能：
  - 合理设置速率限制窗口与阈值；利用对象存储公开链接减少应用服务器负载。

章节来源
- [lib/security.ts:16-61](file://lib/security.ts#L16-L61)
- [lib/security.ts:65-120](file://lib/security.ts#L65-L120)
- [lib/rate-limiter.ts:76-109](file://lib/rate-limiter.ts#L76-L109)
- [app/api/admin/maps/route.ts:12-24](file://app/api/admin/maps/route.ts#L12-L24)
- [app/api/admin/mod-versions/route.ts:11-23](file://app/api/admin/mod-versions/route.ts#L11-L23)