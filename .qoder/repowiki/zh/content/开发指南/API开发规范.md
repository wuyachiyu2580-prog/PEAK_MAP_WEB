# API开发规范

<cite>
**本文引用的文件**
- [app/api/admin/login/route.ts](file://app/api/admin/login/route.ts)
- [app/api/admin/maps/route.ts](file://app/api/admin/maps/route.ts)
- [app/api/admin/mod-versions/route.ts](file://app/api/admin/mod-versions/route.ts)
- [app/api/admin/settings/route.ts](file://app/api/admin/settings/route.ts)
- [app/api/admin/verify/route.ts](file://app/api/admin/verify/route.ts)
- [app/api/upload/route.ts](file://app/api/upload/route.ts)
- [lib/auth-tokens.ts](file://lib/auth-tokens.ts)
- [lib/rate-limiter.ts](file://lib/rate-limiter.ts)
- [lib/security.ts](file://lib/security.ts)
</cite>

## 目录
1. 引言
2. 项目结构
3. 核心组件
4. 架构总览
5. 详细组件分析
6. 依赖关系分析
7. 性能考虑
8. 故障排查指南
9. 结论
10. 附录

## 引言
本规范面向 PEAK-MAP 项目的 API 开发与维护，基于现有 Next.js App Router 的 API 路由实现，总结并提炼出统一的组织结构、命名规范、端点设计原则、响应格式、参数校验、错误处理、安全策略、性能优化与测试调试方法。目标是提升团队协作效率、保障系统安全与稳定性，并为后续扩展提供一致的工程实践。

## 项目结构
- API 路由采用 Next.js App Router 的约定式路由：在 app/api 下按功能域划分目录，每个路由文件对应一个独立的 API 端点。
- 现有 API 分类：
  - 管理员认证与令牌校验：/api/admin/login、/api/admin/verify
  - 管理员后台管理：/api/admin/maps、/api/admin/mod-versions、/api/admin/settings
  - 文件上传：/api/upload
- 安全与通用能力：
  - 认证令牌生成/存储/校验：lib/auth-tokens.ts
  - 速率限制与安全事件日志：lib/rate-limiter.ts
  - 输入与文件安全校验：lib/security.ts

```mermaid
graph TB
subgraph "API 路由"
L["/api/admin/login<br/>POST 登录"]
V["/api/admin/verify<br/>POST 校验令牌"]
M["/api/admin/maps<br/>PUT/DELETE 写操作"]
MV["/api/admin/mod-versions<br/>POST/PUT/DELETE 写操作"]
S["/api/admin/settings<br/>PUT/POST 写操作"]
U["/api/upload<br/>POST 上传"]
end
subgraph "安全与通用库"
AT["lib/auth-tokens.ts<br/>令牌生成/校验/存储"]
RL["lib/rate-limiter.ts<br/>速率限制/锁屏/事件日志"]
SEC["lib/security.ts<br/>XSS/文件校验/路径安全"]
end
L --> AT
L --> RL
V --> AT
M --> AT
M --> SEC
MV --> AT
MV --> SEC
S --> AT
S --> SEC
U --> RL
U --> SEC
```

图表来源
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [app/api/upload/route.ts:1-156](file://app/api/upload/route.ts#L1-L156)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)

章节来源
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [app/api/upload/route.ts:1-156](file://app/api/upload/route.ts#L1-L156)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)

## 核心组件
- 认证与令牌
  - 令牌生成：随机字符串，有效期 24 小时；服务重启后失效。
  - 令牌存储：内存 Map，自动清理过期令牌。
  - 令牌校验：检查是否存在且未过期。
- 速率限制
  - 上传/下载/登录三类动作分别限流，支持锁屏（登录失败次数过多）。
  - 提供剩余配额与重置倒计时返回。
- 安全校验
  - XSS 检测：脚本标签、事件属性、表达式等模式匹配。
  - 文件类型与大小：JSON 限制 2MB，图片限制 1MB；禁止 SVG。
  - 存储路径安全：文件名清洗与唯一路径生成。
- 数据库交互
  - 使用 Supabase 客户端进行 CRUD 操作，写操作统一鉴权。

章节来源
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)

## 架构总览
下图展示管理员上传流程的关键调用链与安全控制点。

```mermaid
sequenceDiagram
participant C as "客户端"
participant API as "/api/upload"
participant RL as "速率限制"
participant SEC as "安全校验"
participant SB as "Supabase"
C->>API : "POST /api/upload (multipart/form-data)"
API->>RL : "checkUploadRateLimit(ip)"
RL-->>API : "{ allowed, resetIn }"
API->>SEC : "validateMapMetadata(...)"
API->>SEC : "validateJsonFile(...)"
API->>SEC : "validateImageFile(...)"
API->>SB : "storage.upload(JSON)"
SB-->>API : "publicUrl(JSON)"
API->>SB : "storage.upload(图片, 可选)"
API->>SB : "insert(map记录)"
API-->>C : "{ success } 或错误响应"
```

图表来源
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/rate-limiter.ts:76-82](file://lib/rate-limiter.ts#L76-L82)
- [lib/security.ts:63-120](file://lib/security.ts#L63-L120)

## 详细组件分析

### 管理员登录 /api/admin/login
- 方法与路径
  - POST /api/admin/login
- 功能要点
  - 基于 IP 的登录速率限制与锁屏保护。
  - 读取环境变量 ADMIN_PASSWORD 进行比对。
  - 成功后生成并存储令牌，返回 token。
- 错误处理
  - 缺少/错误密码：401。
  - 服务器未配置管理员密码：500。
  - 请求格式错误：400。
  - IP 被锁：429 并提示剩余锁定秒数。
- 安全建议
  - 生产环境应使用强口令与 HTTPS。
  - 可引入多因素认证与审计日志。

章节来源
- [app/api/admin/login/route.ts:11-64](file://app/api/admin/login/route.ts#L11-L64)

### 令牌校验 /api/admin/verify
- 方法与路径
  - POST /api/admin/verify
- 功能要点
  - 接收 token 并校验有效性。
- 返回
  - { valid: true } 或 { valid: false, error }。
- 状态码
  - 400：请求格式错误。
  - 401：未提供或无效 token。

章节来源
- [app/api/admin/verify/route.ts:4-33](file://app/api/admin/verify/route.ts#L4-L33)

### 地图管理 /api/admin/maps
- 方法与路径
  - PUT /api/admin/maps（更新）
  - DELETE /api/admin/maps（删除）
  - GET /api/admin/maps（拒绝）
- 鉴权
  - Bearer Token，缺失或无效返回 401。
- 参数与校验
  - 更新：需提供 id；字段内容经 XSS 校验与 trim。
  - 删除：查询参数 id 必填。
- 数据库
  - maps 表更新/删除。
- 错误处理
  - 400：缺少参数或校验失败。
  - 401：未授权。
  - 500：数据库错误。

章节来源
- [app/api/admin/maps/route.ts:26-102](file://app/api/admin/maps/route.ts#L26-L102)
- [lib/security.ts:29-61](file://lib/security.ts#L29-L61)

### MOD 版本管理 /api/admin/mod-versions
- 方法与路径
  - POST /api/admin/mod-versions（新增）
  - PUT /api/admin/mod-versions（更新）
  - DELETE /api/admin/mod-versions（删除）
- 鉴权
  - Bearer Token。
- 参数与校验
  - 新增/更新：version_name 非空、去空白、XSS 检测。
  - 删除：查询参数 id 必填。
  - 重复键：409。
- 数据库
  - mod_versions 表 upsert/insert/delete。
- 错误处理
  - 400：参数/校验错误。
  - 401：未授权。
  - 409：冲突。
  - 500：数据库错误。

章节来源
- [app/api/admin/mod-versions/route.ts:25-115](file://app/api/admin/mod-versions/route.ts#L25-L115)
- [lib/security.ts:16-18](file://lib/security.ts#L16-L18)

### 站点设置管理 /api/admin/settings
- 方法与路径
  - PUT /api/admin/settings（单个更新）
  - POST /api/admin/settings（批量更新）
- 鉴权
  - Bearer Token。
- 参数与校验
  - 单个：key 必填且为字符串；value 经 XSS 检测。
  - 批量：settings 数组，逐项 XSS 检测。
  - 冲突策略：onConflict=key upsert。
- 数据库
  - site_config 表 upsert。
- 错误处理
  - 400：参数/校验错误。
  - 401：未授权。
  - 500：数据库错误。

章节来源
- [app/api/admin/settings/route.ts:25-92](file://app/api/admin/settings/route.ts#L25-L92)
- [lib/security.ts:16-18](file://lib/security.ts#L16-L18)

### 文件上传 /api/upload
- 方法与路径
  - POST /api/upload（multipart/form-data）
- 流程与校验
  - 速率限制：每分钟最多 5 次，超限 429。
  - 元数据校验：XSS 检测与长度限制。
  - JSON 文件：扩展名 .json、MIME 合法、大小 ≤ 2MB。
  - 图片文件：可选，扩展名与 MIME 白名单、大小 ≤ 1MB，禁传 SVG。
  - 存储：生成安全路径，上传至 Supabase Storage，获取公开链接。
  - 数据库：插入 maps 记录（含 JSON 与图片链接）。
- 错误处理
  - 400：缺少文件/参数/校验失败。
  - 401：未授权（鉴权失败时）。
  - 429：速率限制。
  - 500：存储/数据库错误。
- 安全建议
  - 对上传文件进行二次扫描（病毒/恶意内容）。
  - 限制并发与总大小，避免资源耗尽。

章节来源
- [app/api/upload/route.ts:16-156](file://app/api/upload/route.ts#L16-L156)
- [lib/rate-limiter.ts:76-82](file://lib/rate-limiter.ts#L76-L82)
- [lib/security.ts:63-120](file://lib/security.ts#L63-L120)

## 依赖关系分析
- 组件耦合
  - 所有写操作均依赖鉴权中间件（Bearer Token）与安全校验工具。
  - 上传流程依赖速率限制与文件安全校验。
- 外部依赖
  - Supabase：数据库与对象存储。
  - Next.js：App Router 约定式路由与 NextResponse。
- 潜在风险
  - 令牌存储为内存 Map，不适合生产；建议迁移到 Redis 或数据库会话表。
  - 速率限制为内存实现，多实例部署需共享存储。

```mermaid
graph LR
R1["/api/admin/login"] --> T["lib/auth-tokens.ts"]
R1 --> L["lib/rate-limiter.ts"]
R2["/api/admin/verify"] --> T
R3["/api/admin/maps"] --> T
R3 --> S["lib/security.ts"]
R4["/api/admin/mod-versions"] --> T
R4 --> S
R5["/api/admin/settings"] --> T
R5 --> S
R6["/api/upload"] --> L
R6 --> S
R6 --> DB["Supabase"]
```

图表来源
- [app/api/admin/login/route.ts:1-10](file://app/api/admin/login/route.ts#L1-L10)
- [app/api/admin/verify/route.ts:1-3](file://app/api/admin/verify/route.ts#L1-L3)
- [app/api/admin/maps/route.ts:1-9](file://app/api/admin/maps/route.ts#L1-L9)
- [app/api/admin/mod-versions/route.ts:1-9](file://app/api/admin/mod-versions/route.ts#L1-L9)
- [app/api/admin/settings/route.ts:1-9](file://app/api/admin/settings/route.ts#L1-L9)
- [app/api/upload/route.ts:1-14](file://app/api/upload/route.ts#L1-L14)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)

## 性能考虑
- 速率限制
  - 上传/下载/登录窗口化计数，定期清理过期条目，避免内存膨胀。
  - 登录失败达到阈值进入锁屏，锁定期满后自动释放。
- 存储与网络
  - 上传文件前先做类型与大小校验，减少无效 IO。
  - 图片上传失败不阻塞主流程，降级处理。
- 缓存策略
  - 当前未实现缓存层。建议对只读列表/配置等场景引入短期缓存（如 Edge/CDN 缓存），并配合 ETag/Last-Modified。
- 并发与资源
  - 控制单次上传大小与并发数，避免 OOM 与超时。
- 日志与可观测性
  - 安全事件统一记录，便于追踪与告警。

章节来源
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [app/api/upload/route.ts:16-156](file://app/api/upload/route.ts#L16-L156)

## 故障排查指南
- 常见错误与定位
  - 400：请求体格式错误或参数缺失/非法（查看具体错误消息）。
  - 401：Authorization 头缺失/格式错误或 token 无效/过期。
  - 409：写入冲突（如重复键）。
  - 429：触发速率限制，关注 resetIn 字段。
  - 500：数据库或存储错误，检查 Supabase 日志。
- 定位步骤
  - 检查请求头 Authorization 是否为 Bearer Token。
  - 校验请求体字段是否通过 XSS/长度/类型校验。
  - 查看安全事件日志中的 [SECURITY] 条目。
  - 在本地/生产环境开启更详细的错误回溯与指标采集。
- 建议
  - 对外暴露统一的错误响应结构，便于前端解析与用户提示。

章节来源
- [app/api/admin/login/route.ts:14-58](file://app/api/admin/login/route.ts#L14-L58)
- [app/api/admin/maps/route.ts:34-65](file://app/api/admin/maps/route.ts#L34-L65)
- [app/api/admin/mod-versions/route.ts:32-58](file://app/api/admin/mod-versions/route.ts#L32-L58)
- [app/api/admin/settings/route.ts:32-50](file://app/api/admin/settings/route.ts#L32-L50)
- [app/api/admin/verify/route.ts:4-31](file://app/api/admin/verify/route.ts#L4-L31)
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)
- [lib/rate-limiter.ts:123-130](file://lib/rate-limiter.ts#L123-L130)

## 结论
本规范以现有实现为基础，明确了 API 路由组织、端点设计、参数校验、错误处理与安全策略。建议在生产环境中替换内存令牌存储为持久化方案，完善 CSRF 与跨域白名单策略，并引入缓存与监控体系，持续提升系统的安全性、稳定性和可维护性。

## 附录

### API 路由组织与命名规范
- 目录结构
  - app/api/<领域>/<资源>/<动作>/route.ts
  - 示例：/api/admin/maps、/api/admin/mod-versions、/api/admin/settings、/api/upload
- 命名建议
  - 资源使用名词复数形式，动作为小写。
  - 动作粒度：按资源维度区分，避免过度聚合。
- 方法约束
  - 写操作仅暴露必要方法（如 PUT/DELETE），GET 明确拒绝时返回 405。

章节来源
- [app/api/admin/maps/route.ts:26-102](file://app/api/admin/maps/route.ts#L26-L102)
- [app/api/admin/mod-versions/route.ts:25-115](file://app/api/admin/mod-versions/route.ts#L25-L115)
- [app/api/admin/settings/route.ts:25-92](file://app/api/admin/settings/route.ts#L25-L92)
- [app/api/upload/route.ts:16-156](file://app/api/upload/route.ts#L16-L156)

### 端点设计原则
- RESTful 设计
  - 使用资源导向的路径与标准动词。
  - 使用查询参数传递过滤条件，使用请求体传递变更数据。
- HTTP 状态码
  - 200：成功获取/修改。
  - 201：创建成功。
  - 400：参数/格式错误。
  - 401：未授权。
  - 404：资源不存在。
  - 409：写入冲突。
  - 429：速率限制。
  - 500：服务器内部错误。
- 响应格式
  - 成功：{ success: true, ... }
  - 失败：{ error: string, resetIn?: number }
  - 令牌校验：{ valid: boolean, error?: string }

章节来源
- [app/api/admin/login/route.ts:19-56](file://app/api/admin/login/route.ts#L19-L56)
- [app/api/admin/verify/route.ts:16-31](file://app/api/admin/verify/route.ts#L16-L31)
- [app/api/admin/maps/route.ts:59-65](file://app/api/admin/maps/route.ts#L59-L65)
- [app/api/admin/mod-versions/route.ts:48-58](file://app/api/admin/mod-versions/route.ts#L48-L58)
- [app/api/admin/settings/route.ts:46-50](file://app/api/admin/settings/route.ts#L46-L50)
- [app/api/upload/route.ts:142-149](file://app/api/upload/route.ts#L142-L149)

### 请求参数验证与数据校验规则
- XSS 检测
  - 检测脚本标签、事件属性、表达式等模式。
- 输入长度与类型
  - 地图元数据字段长度限制与必填校验。
- 文件校验
  - JSON：扩展名 .json、MIME 白名单、大小 ≤ 2MB。
  - 图片：扩展名与 MIME 白名单、大小 ≤ 1MB、禁传 SVG。
- 存储路径
  - 清洗文件名，生成带时间戳与随机串的唯一路径。

章节来源
- [lib/security.ts:16-61](file://lib/security.ts#L16-L61)
- [lib/security.ts:71-120](file://lib/security.ts#L71-L120)
- [lib/security.ts:124-152](file://lib/security.ts#L124-L152)

### 错误处理与异常响应格式
- 统一错误响应
  - { error: string, resetIn?: number }
- 状态码映射
  - 400：参数/校验/格式错误。
  - 401：未授权/令牌无效。
  - 409：冲突。
  - 429：速率限制。
  - 500：服务器错误。
- 安全日志
  - 记录事件类型、IP、详情，便于审计。

章节来源
- [lib/rate-limiter.ts:123-130](file://lib/rate-limiter.ts#L123-L130)
- [app/api/admin/login/route.ts:19-56](file://app/api/admin/login/route.ts#L19-L56)
- [app/api/admin/maps/route.ts:42-47](file://app/api/admin/maps/route.ts#L42-L47)
- [app/api/admin/mod-versions/route.ts:34-40](file://app/api/admin/mod-versions/route.ts#L34-L40)
- [app/api/admin/settings/route.ts:34-40](file://app/api/admin/settings/route.ts#L34-L40)
- [app/api/upload/route.ts:23-27](file://app/api/upload/route.ts#L23-L27)

### API 安全规范
- 身份验证
  - 管理员登录后获取 Bearer Token；所有写操作需携带有效 Token。
- 授权
  - 每个写操作显式校验 Token，缺失或无效返回 401。
- 输入验证
  - 所有文本输入先做 XSS 检测与长度限制。
- 文件安全
  - 严格限制文件类型与大小，禁传 SVG。
- 速率限制
  - 登录失败多次锁屏，上传/下载窗口化限流。
- CSRF 与跨域
  - 工具函数提供 Referer/Origin 校验基础能力，建议在网关或中间件启用。

章节来源
- [app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
- [app/api/admin/maps/route.ts:12-32](file://app/api/admin/maps/route.ts#L12-L32)
- [app/api/admin/mod-versions/route.ts:11-30](file://app/api/admin/mod-versions/route.ts#L11-L30)
- [app/api/admin/settings/route.ts:11-30](file://app/api/admin/settings/route.ts#L11-L30)
- [lib/security.ts:16-18](file://lib/security.ts#L16-L18)
- [lib/security.ts:63-120](file://lib/security.ts#L63-L120)
- [lib/rate-limiter.ts:84-109](file://lib/rate-limiter.ts#L84-L109)
- [lib/security.ts:154-167](file://lib/security.ts#L154-L167)

### API 文档编写标准与示例代码
- 文档模板
  - 路径、方法、鉴权、请求体/查询参数、响应示例、错误码。
- 示例代码路径
  - 登录接口：[app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
  - 令牌校验：[app/api/admin/verify/route.ts:4-31](file://app/api/admin/verify/route.ts#L4-L31)
  - 地图更新：[app/api/admin/maps/route.ts:27-65](file://app/api/admin/maps/route.ts#L27-L65)
  - MOD 版本管理：[app/api/admin/mod-versions/route.ts:26-114](file://app/api/admin/mod-versions/route.ts#L26-L114)
  - 站点设置：[app/api/admin/settings/route.ts:26-91](file://app/api/admin/settings/route.ts#L26-L91)
  - 上传接口：[app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)

章节来源
- [app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
- [app/api/admin/verify/route.ts:4-31](file://app/api/admin/verify/route.ts#L4-L31)
- [app/api/admin/maps/route.ts:27-65](file://app/api/admin/maps/route.ts#L27-L65)
- [app/api/admin/mod-versions/route.ts:26-114](file://app/api/admin/mod-versions/route.ts#L26-L114)
- [app/api/admin/settings/route.ts:26-91](file://app/api/admin/settings/route.ts#L26-L91)
- [app/api/upload/route.ts:16-150](file://app/api/upload/route.ts#L16-L150)

### API 性能优化与缓存策略
- 上传链路
  - 前置校验减少无效 IO；图片上传失败降级。
- 速率限制
  - 窗口化计数与周期清理，避免内存泄漏。
- 缓存
  - 对只读列表/配置等场景引入短期缓存与 ETag。
- 并发
  - 控制并发与单次大小，避免资源耗尽。

章节来源
- [app/api/upload/route.ts:16-156](file://app/api/upload/route.ts#L16-L156)
- [lib/rate-limiter.ts:30-51](file://lib/rate-limiter.ts#L30-L51)

### API 测试方法与调试技巧
- 单元测试
  - 对安全校验函数（XSS/文件校验/路径安全）编写边界用例。
- 集成测试
  - 使用 Supabase 测试实例，覆盖完整上传/更新流程。
- 调试技巧
  - 关注安全事件日志；对 429/401/500 场景增加重试与退避。
  - 使用 Postman/curl 验证鉴权与参数校验行为。

章节来源
- [lib/security.ts:16-61](file://lib/security.ts#L16-L61)
- [lib/security.ts:71-120](file://lib/security.ts#L71-L120)
- [lib/rate-limiter.ts:123-130](file://lib/rate-limiter.ts#L123-L130)