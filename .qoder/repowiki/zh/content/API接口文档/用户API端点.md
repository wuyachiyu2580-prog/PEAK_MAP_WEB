# 用户API端点

<cite>
**本文档引用的文件**
- [app/api/upload/route.ts](file://app/api/upload/route.ts)
- [lib/rate-limiter.ts](file://lib/rate-limiter.ts)
- [lib/security.ts](file://lib/security.ts)
- [lib/supabase.ts](file://lib/supabase.ts)
- [supabase/migrations/20260527102206_001_create_maps_table.sql](file://supabase/migrations/20260527102206_001_create_maps_table.sql)
- [supabase/migrations/20260527102438_002_create_storage_buckets.sql](file://supabase/migrations/20260527102438_002_create_storage_buckets.sql)
- [components/UploadModal.tsx](file://components/UploadModal.tsx)
- [lib/types.ts](file://lib/types.ts)
- [package.json](file://package.json)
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
本文件面向PEAK-MAP项目的用户API端点，重点围绕“地图上传”API进行深入技术文档化。内容涵盖：
- 完整的POST请求处理流程与表单数据解析
- 文件类型与大小验证机制（JSON与图片）
- 地图元数据验证与XSS防护
- 上传速率限制与安全事件日志
- Supabase存储系统使用（安全路径生成、公共URL获取）
- 数据库插入与错误处理
- API使用示例（curl与JavaScript客户端）
- 常见错误与故障排除

## 项目结构
该API位于Next.js应用的App Router中，采用Server Action风格的路由处理器，结合前端组件通过FormData提交数据，后端统一进行安全校验与存储。

```mermaid
graph TB
subgraph "前端"
UM["UploadModal.tsx<br/>表单与文件选择"]
end
subgraph "后端API"
URoute["/api/upload/route.ts<br/>POST处理器"]
Sec["lib/security.ts<br/>安全与验证"]
RL["lib/rate-limiter.ts<br/>速率限制与日志"]
end
subgraph "Supabase"
SBClient["lib/supabase.ts<br/>客户端初始化"]
BucketJSON["存储桶: map-json"]
BucketIMG["存储桶: map-images"]
DBMaps["表: maps"]
end
UM --> |"FormData提交"| URoute
URoute --> RL
URoute --> Sec
URoute --> SBClient
SBClient --> BucketJSON
SBClient --> BucketIMG
SBClient --> DBMaps
```

图表来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)

章节来源
- [app/api/upload/route.ts:1-156](file://app/api/upload/route.ts#L1-L156)
- [components/UploadModal.tsx:1-336](file://components/UploadModal.tsx#L1-L336)

## 核心组件
- 上传API处理器：负责接收FormData、执行速率限制、元数据与文件验证、上传到Supabase Storage、生成公共URL、写入数据库。
- 安全工具集：包含XSS检测、输入清理、文件类型与大小验证、安全文件名与存储路径生成、CSRF相关辅助。
- 速率限制器：基于内存的IP级限流，支持上传、下载与登录场景，并提供安全事件日志。
- Supabase客户端：封装环境变量初始化，供API与前端共享使用。
- 数据库与存储策略：通过迁移脚本定义maps表与两个存储桶的权限策略。

章节来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)
- [supabase/migrations/20260527102206_001_create_maps_table.sql:1-66](file://supabase/migrations/20260527102206_001_create_maps_table.sql#L1-L66)
- [supabase/migrations/20260527102438_002_create_storage_buckets.sql:1-41](file://supabase/migrations/20260527102438_002_create_storage_buckets.sql#L1-L41)

## 架构总览
下图展示从浏览器到后端API再到Supabase的完整调用链路与数据流。

```mermaid
sequenceDiagram
participant Client as "客户端"
participant UI as "UploadModal.tsx"
participant API as "/api/upload/route.ts"
participant Sec as "security.ts"
participant RL as "rate-limiter.ts"
participant SB as "Supabase"
participant DB as "数据库 : maps"
Client->>UI : 选择JSON与可选图片
UI->>API : POST /api/upload (FormData)
API->>RL : 检查上传速率限制
RL-->>API : 允许/拒绝 + 重置时间
API->>Sec : 验证元数据(XSS)
Sec-->>API : 通过/失败
API->>Sec : 验证JSON文件
Sec-->>API : 通过/失败
API->>Sec : 验证图片文件(可选)
Sec-->>API : 通过/失败
API->>SB : 上传JSON到 map-json
SB-->>API : 返回公共URL
API->>SB : 上传图片到 map-images(可选)
SB-->>API : 返回公共URL(可选)
API->>DB : 插入地图元数据
DB-->>API : 成功/失败
API-->>UI : 返回结果
```

图表来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/security.ts:29-120](file://lib/security.ts#L29-L120)
- [lib/rate-limiter.ts:76-105](file://lib/rate-limiter.ts#L76-L105)

## 详细组件分析

### 上传API处理器（POST /api/upload）
- 请求方法：仅接受POST；GET返回不被允许。
- 速率限制：每60秒最多5次上传，超限返回429并提示重置时间。
- 表单解析：使用request.formData()提取name、author、mod_version、description、json_file、image_file。
- 元数据验证：调用validateMapMetadata进行必填字段与长度校验，并检测恶意内容。
- 文件验证：
  - JSON：大小≤2MB，扩展名为.json，MIME在允许列表内。
  - 图片：大小≤1MB，扩展名在允许列表，MIME在允许列表，显式禁止SVG。
- 存储策略：
  - 使用generateSafeStoragePath生成带唯一标识的安全路径，避免冲突与路径穿越。
  - JSON上传至map-json桶，图片上传至map-images桶。
  - 获取公共URL用于后续数据库存储。
- 数据库插入：向maps表插入name、author、mod_version、description、json_file_url、image_url。
- 错误处理：捕获异常并返回500；针对不同阶段的失败返回相应状态码与错误信息。

```mermaid
flowchart TD
Start(["进入POST处理器"]) --> Rate["检查上传速率限制"]
Rate --> Allowed{"允许上传?"}
Allowed --> |否| RLBlock["返回429 + 重置时间"]
Allowed --> |是| Parse["解析FormData"]
Parse --> Meta["验证元数据(XSS+长度)"]
Meta --> MetaOK{"通过?"}
MetaOK --> |否| MetaErr["记录安全事件并返回400"]
MetaOK --> |是| CheckJSON["验证JSON文件"]
CheckJSON --> JSONOK{"通过?"}
JSONOK --> |否| JSONErr["记录安全事件并返回400"]
JSONOK --> |是| CheckIMG["验证图片文件(可选)"]
CheckIMG --> IMGOK{"通过?"}
IMGOK --> |否| IMGErr["记录安全事件并返回400"]
IMGOK --> UploadJSON["上传JSON到map-json"]
UploadJSON --> JSONErr2{"上传失败?"}
JSONErr2 --> |是| JSONErr2Resp["返回500"]
JSONErr2 --> |否| GetJSONURL["获取JSON公共URL"]
GetJSONURL --> UploadIMG["上传图片到map-images(可选)"]
UploadIMG --> IMGErr2{"上传失败?"}
IMGErr2 --> |是| Continue["继续但不设置图片URL"]
IMGErr2 --> |否| GetIMGURL["获取图片公共URL"]
GetIMGURL --> InsertDB["插入maps表"]
Continue --> InsertDB
InsertDB --> DBErr{"插入失败?"}
DBErr --> |是| DBErrResp["返回500"]
DBErr --> |否| Success["返回成功响应"]
```

图表来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/security.ts:71-120](file://lib/security.ts#L71-L120)
- [lib/rate-limiter.ts:76-78](file://lib/rate-limiter.ts#L76-L78)

章节来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)

### 安全与验证模块（security.ts）
- XSS与输入清理：
  - 包含恶意模式检测（如<script>、javascript:、on事件、data:text/html等）。
  - 输入清理：去除首尾空白、截断至最大长度、返回是否安全与清理后的字符串。
  - 地图元数据验证：必填字段校验、长度限制、恶意内容检测。
- 文件类型与大小验证：
  - JSON：允许MIME为application/json或text/plain，扩展名必须为.json，大小≤2MB。
  - 图片：允许MIME为image/jpeg、image/png、image/gif、image/webp，扩展名在允许列表，大小≤1MB，显式禁止image/svg+xml。
- 文件名与存储路径安全：
  - sanitizeFileName：移除路径穿越与非法字符，保留中文、字母、数字、点、连字符。
  - generateSafeStoragePath：使用时间戳+随机串作为唯一ID，避免冲突与可预测性。
- CSRF辅助：
  - validateReferer：根据可配置的允许来源校验请求来源。
  - isWriteMethod：判断是否为写操作方法。

章节来源
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)

### 速率限制与安全事件日志（rate-limiter.ts）
- 限流策略：
  - 上传：60秒窗口内最多5次；下载：60秒窗口内最多20次；登录：失败累计≥5次锁定15分钟。
  - 内存存储，定期清理过期条目。
- 安全事件日志：
  - 支持事件类型：UPLOAD_RATE_LIMIT、DOWNLOAD_RATE_LIMIT、LOGIN_FAILURE、LOGIN_LOCKOUT、FILE_TYPE_REJECTED、TOKEN_INVALID、XSS_BLOCKED、CSRF_BLOCKED。
  - 记录格式包含时间戳、类型、IP与详情，输出到控制台。
- IP提取：
  - 优先取x-forwarded-for第一个值，其次取x-real-ip，否则默认127.0.0.1。

章节来源
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)

### Supabase存储与数据库策略
- 存储桶：
  - map-json：公共读取，上传仅认证用户，文件大小限制2MB，允许MIME为application/json或text/plain。
  - map-images：公共读取，上传仅认证用户，文件大小限制1MB，允许MIME为image/jpeg、image/png、image/gif、image/webp。
- 数据库表maps：
  - 字段：id、name、author、mod_version、description、json_file_url、image_url、downloads、created_at。
  - RLS策略：公开SELECT；管理员INSERT/UPDATE/DELETE。
  - 索引：按name、author、mod_version、created_at降序、downloads降序优化查询。

章节来源
- [supabase/migrations/20260527102438_002_create_storage_buckets.sql:13-41](file://supabase/migrations/20260527102438_002_create_storage_buckets.sql#L13-L41)
- [supabase/migrations/20260527102206_001_create_maps_table.sql:22-66](file://supabase/migrations/20260527102206_001_create_maps_table.sql#L22-L66)

### 前端交互与调用（UploadModal.tsx）
- 表单字段：name、author、mod_version（来自mod_versions）、description、json_file（必填）、image_file（可选）。
- 前端本地验证：JSON文件大小≤2MB且扩展名为.json；图片大小≤1MB且MIME在允许列表。
- 提交方式：使用FormData通过fetch POST /api/upload，成功后提示并关闭弹窗。
- 依赖Supabase客户端与站点配置上下文。

章节来源
- [components/UploadModal.tsx:38-156](file://components/UploadModal.tsx#L38-L156)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)

## 依赖关系分析
- API处理器依赖：
  - 速率限制器：checkUploadRateLimit、logSecurityEvent、getClientIP。
  - 安全工具：validateMapMetadata、validateJsonFile、validateImageFile、generateSafeStoragePath。
  - Supabase客户端：createClient初始化，用于Storage与PostgreSQL操作。
- 前端依赖：
  - UploadModal使用Supabase客户端进行mod_versions查询与上传调用。
  - 类型定义：Map、MapInsert、ModVersion等。

```mermaid
graph LR
URoute["/api/upload/route.ts"] --> RL["lib/rate-limiter.ts"]
URoute --> Sec["lib/security.ts"]
URoute --> SB["lib/supabase.ts"]
UM["components/UploadModal.tsx"] --> SB
UM --> Types["lib/types.ts"]
```

图表来源
- [app/api/upload/route.ts:1-14](file://app/api/upload/route.ts#L1-L14)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/supabase.ts:1-7](file://lib/supabase.ts#L1-L7)
- [components/UploadModal.tsx:24-27](file://components/UploadModal.tsx#L24-L27)
- [lib/types.ts:1-35](file://lib/types.ts#L1-L35)

章节来源
- [package.json:12-75](file://package.json#L12-L75)

## 性能考虑
- 上传速率限制：通过内存Map维护每个IP的请求时间戳，窗口清理降低内存占用。
- 文件大小限制：前端与后端双重限制，减少无效请求与存储压力。
- 存储路径唯一性：时间戳+随机串组合，避免重复与冲突，提升并发安全性。
- 数据库索引：按常用查询字段建立索引，提升检索性能。
- 异常处理：统一捕获与返回，避免未处理异常导致服务中断。

## 故障排除指南
- 400错误（元数据或文件验证失败）
  - 缺少必填字段：检查name、author、mod_version是否为空。
  - 超出长度限制：name≤100、author≤50、mod_version≤20、description≤2000。
  - 包含恶意内容：检查XSS模式匹配，清理输入。
  - JSON文件问题：确保扩展名为.json，大小≤2MB，MIME在允许列表。
  - 图片文件问题：确保大小≤1MB，扩展名与MIME在允许列表，禁止SVG。
- 429错误（上传速率限制）
  - 等待重置时间或降低上传频率。
- 500错误（服务器内部错误）
  - JSON上传失败：检查Supabase存储桶权限与网络连接。
  - 数据库插入失败：检查maps表结构与RLS策略。
- 日志定位
  - 控制台输出包含安全事件类型、IP与详情，便于排查XSS阻断、文件类型拒绝、速率限制等。

章节来源
- [app/api/upload/route.ts:20-27](file://app/api/upload/route.ts#L20-L27)
- [app/api/upload/route.ts:47-50](file://app/api/upload/route.ts#L47-L50)
- [app/api/upload/route.ts:62-65](file://app/api/upload/route.ts#L62-L65)
- [app/api/upload/route.ts:74-77](file://app/api/upload/route.ts#L74-L77)
- [app/api/upload/route.ts:91-94](file://app/api/upload/route.ts#L91-L94)
- [app/api/upload/route.ts:137-140](file://app/api/upload/route.ts#L137-L140)
- [lib/rate-limiter.ts:123-130](file://lib/rate-limiter.ts#L123-L130)

## 结论
PEAK-MAP的地图上传API通过严格的前端与后端安全校验、速率限制与日志记录、安全的存储路径生成与公共URL获取，以及数据库RLS策略，构建了可靠的地图上传能力。建议在生产环境中配合反向代理与CDN进一步优化性能与安全性。

## 附录

### API使用示例

- curl示例
  - 上传地图（包含JSON与可选图片）
    ```bash
    curl -X POST https://your-domain.com/api/upload \
      -F name="示例地图" \
      -F author="作者名" \
      -F mod_version="1.0.0" \
      -F description="地图介绍" \
      -F json_file=@map.json \
      -F image_file=@cover.jpg
    ```
  - 仅上传JSON
    ```bash
    curl -X POST https://your-domain.com/api/upload \
      -F name="示例地图" \
      -F author="作者名" \
      -F mod_version="1.0.0" \
      -F json_file=@map.json
    ```

- JavaScript客户端示例
  - 使用FormData提交
    ```javascript
    const formData = new FormData();
    formData.append('name', '示例地图');
    formData.append('author', '作者名');
    formData.append('mod_version', '1.0.0');
    formData.append('description', '地图介绍');
    formData.append('json_file', jsonFileInput.files[0]);
    if (imageFileInput.files[0]) {
      formData.append('image_file', imageFileInput.files[0]);
    }

    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData,
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || '上传失败');
    }
    console.log('上传成功');
    ```

章节来源
- [components/UploadModal.tsx:113-156](file://components/UploadModal.tsx#L113-L156)