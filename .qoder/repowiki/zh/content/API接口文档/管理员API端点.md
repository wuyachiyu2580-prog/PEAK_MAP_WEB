# 管理员API端点

<cite>
**本文档引用的文件**
- [app/api/admin/login/route.ts](file://app/api/admin/login/route.ts)
- [app/api/admin/maps/route.ts](file://app/api/admin/maps/route.ts)
- [app/api/admin/settings/route.ts](file://app/api/admin/settings/route.ts)
- [app/api/admin/verify/route.ts](file://app/api/admin/verify/route.ts)
- [app/api/admin/mod-versions/route.ts](file://app/api/admin/mod-versions/route.ts)
- [lib/auth-tokens.ts](file://lib/auth-tokens.ts)
- [lib/security.ts](file://lib/security.ts)
- [lib/rate-limiter.ts](file://lib/rate-limiter.ts)
- [contexts/AuthContext.tsx](file://contexts/AuthContext.tsx)
- [app/admin/page.tsx](file://app/admin/page.tsx)
- [lib/types.ts](file://lib/types.ts)
- [supabase/migrations/20260527102206_001_create_maps_table.sql](file://supabase/migrations/20260527102206_001_create_maps_table.sql)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql)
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

PEAK-MAP是一个基于Next.js构建的地图管理平台，管理员API端点提供了完整的后台管理功能。本文档详细介绍了管理员认证系统、地图管理API、站点配置管理API和令牌验证API的实现细节。

该系统采用JWT令牌认证机制，结合速率限制和安全防护措施，确保管理员操作的安全性和可靠性。所有API端点都经过严格的输入验证和安全检查，防止常见的Web攻击如XSS和CSRF。

## 项目结构

PEAK-MAP项目采用模块化架构设计，管理员API端点位于`app/api/admin/`目录下，每个功能模块都有独立的路由文件：

```mermaid
graph TB
subgraph "管理员API层"
Login[登录认证<br/>/api/admin/login]
Verify[令牌验证<br/>/api/admin/verify]
Maps[地图管理<br/>/api/admin/maps]
Settings[站点配置<br/>/api/admin/settings]
ModVersions[MOD版本管理<br/>/api/admin/mod-versions]
end
subgraph "安全层"
AuthTokens[认证令牌<br/>lib/auth-tokens.ts]
Security[安全工具<br/>lib/security.ts]
RateLimiter[速率限制<br/>lib/rate-limiter.ts]
end
subgraph "数据层"
Supabase[Supabase数据库]
MapsTable[maps表]
ConfigTable[site_config表]
VersionsTable[mod_versions表]
end
Login --> AuthTokens
Verify --> AuthTokens
Maps --> AuthTokens
Settings --> AuthTokens
ModVersions --> AuthTokens
Maps --> Security
Settings --> Security
ModVersions --> Security
Maps --> RateLimiter
Settings --> RateLimiter
ModVersions --> RateLimiter
AuthTokens --> Supabase
Security --> Supabase
RateLimiter --> Supabase
Supabase --> MapsTable
Supabase --> ConfigTable
Supabase --> VersionsTable
```

**图表来源**
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)

**章节来源**
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)

## 核心组件

### 认证系统

管理员认证系统采用基于内存的JWT令牌机制，令牌有效期为24小时。系统通过环境变量存储管理员密码，确保安全性。

**令牌生成流程**：
1. 验证管理员密码
2. 生成64位随机令牌
3. 存储令牌到内存映射表
4. 返回令牌给客户端

**令牌验证机制**：
- 检查令牌是否存在
- 验证令牌是否过期（24小时）
- 自动清理过期令牌

### 安全防护

系统实现了多层次的安全防护措施：

1. **输入验证**：所有用户输入都经过恶意内容检测
2. **速率限制**：针对登录尝试实施IP级限制
3. **XSS防护**：使用正则表达式检测潜在的恶意脚本
4. **CSRF保护**：验证请求来源和方法

### 数据库集成

所有管理员操作都通过Supabase进行，支持原子性操作和事务处理。数据库包含三个主要表：
- `maps`：存储地图信息
- `site_config`：存储站点配置
- `mod_versions`：存储MOD版本信息

**章节来源**
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)
- [supabase/migrations/20260527102206_001_create_maps_table.sql:1-66](file://supabase/migrations/20260527102206_001_create_maps_table.sql#L1-L66)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:1-95](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L1-L95)

## 架构概览

管理员API系统采用分层架构，确保职责分离和代码可维护性：

```mermaid
sequenceDiagram
participant Client as 客户端
participant LoginAPI as 登录API
participant AuthLib as 认证库
participant RateLimit as 速率限制
participant Security as 安全检查
participant Supabase as 数据库
Client->>LoginAPI : POST /api/admin/login
LoginAPI->>RateLimit : 检查登录限制
RateLimit-->>LoginAPI : 允许/拒绝
LoginAPI->>Security : 验证管理员密码
Security-->>LoginAPI : 密码正确性
LoginAPI->>AuthLib : 生成JWT令牌
AuthLib-->>LoginAPI : 返回令牌
LoginAPI->>Supabase : 存储令牌
Supabase-->>LoginAPI : 确认存储
LoginAPI-->>Client : 返回令牌
Note over Client,Supabase : 管理员令牌验证流程
Client->>VerifyAPI : POST /api/admin/verify
VerifyAPI->>AuthLib : 验证令牌
AuthLib-->>VerifyAPI : 返回验证结果
VerifyAPI-->>Client : 返回验证状态
```

**图表来源**
- [app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
- [app/api/admin/verify/route.ts:4-32](file://app/api/admin/verify/route.ts#L4-L32)
- [lib/auth-tokens.ts:9-37](file://lib/auth-tokens.ts#L9-L37)
- [lib/rate-limiter.ts:84-109](file://lib/rate-limiter.ts#L84-L109)

系统架构特点：
- **无状态设计**：API端点保持无状态，便于水平扩展
- **中间件模式**：统一的认证和安全检查机制
- **异常处理**：完善的错误处理和状态码返回
- **日志记录**：详细的安全事件日志记录

## 详细组件分析

### 登录认证API

登录API负责管理员身份验证和JWT令牌发放：

#### 接口规范

**POST /api/admin/login**
- 请求体：`{ password: string }`
- 成功响应：`{ token: string }`
- 失败响应：`{ error: string }`

#### 认证流程

```mermaid
flowchart TD
Start([开始登录]) --> GetIP[获取客户端IP]
GetIP --> CheckLock[检查登录限制]
CheckLock --> IsLocked{是否被锁定?}
IsLocked --> |是| ReturnLock[返回429锁定状态]
IsLocked --> |否| ParseBody[解析请求体]
ParseBody --> GetEnv[获取管理员密码]
GetEnv --> HasPassword{密码是否存在?}
HasPassword --> |否| Return500[返回500服务器错误]
HasPassword --> |是| ValidatePass[验证密码]
ValidatePass --> PassCorrect{密码正确?}
PassCorrect --> |否| RecordFailure[记录失败并返回401]
PassCorrect --> |是| ResetCounter[重置失败计数器]
ResetCounter --> GenerateToken[生成JWT令牌]
GenerateToken --> StoreToken[存储令牌]
StoreToken --> ReturnToken[返回令牌]
ReturnLock --> End([结束])
Return500 --> End
RecordFailure --> End
ReturnToken --> End
```

**图表来源**
- [app/api/admin/login/route.ts:11-58](file://app/api/admin/login/route.ts#L11-L58)
- [lib/rate-limiter.ts:84-109](file://lib/rate-limiter.ts#L84-L109)

#### 安全特性

- **速率限制**：每IP最多5次登录尝试，超过后锁定15分钟
- **错误处理**：密码错误时增加失败计数
- **环境变量**：管理员密码存储在环境变量中
- **安全日志**：记录所有安全相关事件

**章节来源**
- [app/api/admin/login/route.ts:1-64](file://app/api/admin/login/route.ts#L1-L64)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)

### 令牌验证API

令牌验证API用于检查JWT令牌的有效性，支持客户端自动验证：

#### 接口规范

**POST /api/admin/verify**
- 请求体：`{ token: string }`
- 成功响应：`{ valid: true }`
- 失败响应：`{ valid: false, error: string }`

#### 验证流程

```mermaid
sequenceDiagram
participant Client as 客户端
participant VerifyAPI as 验证API
participant AuthLib as 认证库
participant Memory as 内存存储
Client->>VerifyAPI : POST /api/admin/verify
VerifyAPI->>VerifyAPI : 解析请求体
VerifyAPI->>AuthLib : verifyToken(token)
AuthLib->>Memory : 检查令牌存在性
Memory-->>AuthLib : 返回令牌状态
AuthLib->>AuthLib : 验证令牌有效性
AuthLib-->>VerifyAPI : 返回验证结果
VerifyAPI-->>Client : 返回验证状态
```

**图表来源**
- [app/api/admin/verify/route.ts:4-32](file://app/api/admin/verify/route.ts#L4-L32)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

**章节来源**
- [app/api/admin/verify/route.ts:1-33](file://app/api/admin/verify/route.ts#L1-L33)
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)

### 地图管理API

地图管理API提供完整的CRUD操作，支持地图的增删改查：

#### 接口规范

**PUT /api/admin/maps** - 更新地图信息
- 请求头：`Authorization: Bearer <token>`
- 请求体：`{ id: string, name: string, author: string, mod_version: string, description?: string }`
- 响应：`{ success: boolean }`

**DELETE /api/admin/maps** - 删除地图
- 请求头：`Authorization: Bearer <token>`
- 查询参数：`id`（地图ID）
- 响应：`{ success: boolean }`

#### 安全验证

所有地图操作都需要通过认证中间件验证：

```mermaid
flowchart TD
Request[接收请求] --> GetAuth[获取Authorization头]
GetAuth --> CheckHeader{是否有Bearer头?}
CheckHeader --> |否| LogEvent[记录安全事件]
CheckHeader --> |是| ExtractToken[提取令牌]
ExtractToken --> VerifyToken[验证令牌]
VerifyToken --> TokenValid{令牌有效?}
TokenValid --> |否| LogEvent
TokenValid --> |是| ProcessRequest[处理业务逻辑]
LogEvent --> Return401[返回401未授权]
ProcessRequest --> ReturnSuccess[返回成功响应]
```

**图表来源**
- [app/api/admin/maps/route.ts:11-24](file://app/api/admin/maps/route.ts#L11-L24)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

#### 输入验证

地图元数据验证包括：
- 必填字段检查
- 字符长度限制
- 恶意内容检测
- 自动清理和标准化

**章节来源**
- [app/api/admin/maps/route.ts:1-102](file://app/api/admin/maps/route.ts#L1-L102)
- [lib/security.ts:29-61](file://lib/security.ts#L29-L61)

### 站点配置管理API

站点配置API允许管理员更新网站的各种设置：

#### 接口规范

**PUT /api/admin/settings** - 更新单个配置
- 请求头：`Authorization: Bearer <token>`
- 请求体：`{ key: string, value: string }`
- 响应：`{ success: boolean }`

**POST /api/admin/settings** - 批量更新配置
- 请求头：`Authorization: Bearer <token>`
- 请求体：`{ settings: Array<{ key: string, value: string }> }`
- 响应：`{ success: boolean }`

#### 配置管理

```mermaid
classDiagram
class SiteConfigAPI {
+PUT updateSetting() Response
+POST batchUpdate() Response
-authenticateAdmin() boolean
-validateInput() ValidationResult
}
class SecurityValidator {
+containsMaliciousContent() boolean
+sanitizeTextInput() SanitizedResult
}
class SupabaseClient {
+upsert() DatabaseResult
+from() TableReference
}
SiteConfigAPI --> SecurityValidator : 使用
SiteConfigAPI --> SupabaseClient : 操作
```

**图表来源**
- [app/api/admin/settings/route.ts:25-85](file://app/api/admin/settings/route.ts#L25-L85)
- [lib/security.ts:16-27](file://lib/security.ts#L16-L27)

**章节来源**
- [app/api/admin/settings/route.ts:1-92](file://app/api/admin/settings/route.ts#L1-L92)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)

### MOD版本管理API

MOD版本管理API提供版本的创建、更新和删除功能：

#### 接口规范

**POST /api/admin/mod-versions** - 创建新版本
- 请求头：`Authorization: Bearer <token>`
- 请求体：`{ version_name: string }`
- 响应：`{ success: boolean, data: ModVersion }`

**PUT /api/admin/mod-versions** - 更新版本
- 请求头：`Authorization: Bearer <token>`
- 请求体：`{ id: string, version_name: string }`
- 响应：`{ success: boolean }`

**DELETE /api/admin/mod-versions** - 删除版本
- 请求头：`Authorization: Bearer <token>`
- 查询参数：`id`（版本ID）
- 响应：`{ success: boolean }`

#### 版本控制

系统支持MOD版本的完整生命周期管理，包括：
- 版本名称唯一性约束
- 自动去重和清理
- 错误处理和状态码返回

**章节来源**
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)

## 依赖关系分析

管理员API系统的核心依赖关系如下：

```mermaid
graph LR
subgraph "API层"
LoginAPI[LoginAPI]
VerifyAPI[VerifyAPI]
MapsAPI[MapsAPI]
SettingsAPI[SettingsAPI]
ModVersionsAPI[ModVersionsAPI]
end
subgraph "服务层"
AuthTokens[AuthTokens]
Security[Security]
RateLimiter[RateLimiter]
end
subgraph "数据层"
Supabase[Supabase]
MapsTable[MapsTable]
ConfigTable[ConfigTable]
VersionsTable[VersionsTable]
end
LoginAPI --> AuthTokens
VerifyAPI --> AuthTokens
MapsAPI --> AuthTokens
SettingsAPI --> AuthTokens
ModVersionsAPI --> AuthTokens
MapsAPI --> Security
SettingsAPI --> Security
ModVersionsAPI --> Security
LoginAPI --> RateLimiter
MapsAPI --> RateLimiter
SettingsAPI --> RateLimiter
ModVersionsAPI --> RateLimiter
AuthTokens --> Supabase
Security --> Supabase
RateLimiter --> Supabase
Supabase --> MapsTable
Supabase --> ConfigTable
Supabase --> VersionsTable
```

**图表来源**
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)

### 组件耦合度

- **低耦合**：各API端点相互独立，职责明确
- **高内聚**：每个模块专注于特定功能领域
- **可扩展性**：新增功能只需添加新的API端点

### 外部依赖

- **Supabase**：提供数据库和对象存储服务
- **Next.js**：提供API路由和服务器端渲染
- **环境变量**：配置敏感信息和运行时参数

**章节来源**
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)
- [lib/security.ts:1-173](file://lib/security.ts#L1-L173)
- [lib/rate-limiter.ts:1-143](file://lib/rate-limiter.ts#L1-L143)

## 性能考虑

### 令牌存储优化

当前实现使用内存映射表存储令牌，具有以下特点：
- **快速访问**：O(1)时间复杂度的令牌查找
- **自动清理**：定期清理过期令牌，避免内存泄漏
- **简单可靠**：无需外部依赖，部署简单

### 速率限制策略

系统采用滑动窗口算法实现智能速率限制：
- **动态窗口**：根据时间窗口自动清理旧记录
- **多维度限制**：针对不同操作类型设置不同限制
- **防滥用**：超过限制时实施临时锁定

### 数据库优化

- **索引优化**：为常用查询字段建立索引
- **批量操作**：支持批量配置更新减少数据库往返
- **原子操作**：使用upsert确保数据一致性

## 故障排除指南

### 常见问题及解决方案

#### 登录失败问题

**症状**：登录请求返回401错误
**可能原因**：
- 管理员密码不正确
- 服务器未配置管理员密码
- 账户被临时锁定

**解决步骤**：
1. 检查环境变量`ADMIN_PASSWORD`是否正确设置
2. 确认密码大小写和特殊字符
3. 等待锁定时间结束后重试

#### 令牌验证失败

**症状**：令牌验证API返回false
**可能原因**：
- 令牌已过期（24小时）
- 令牌不存在于存储中
- 令牌格式不正确

**解决步骤**：
1. 重新登录获取新令牌
2. 检查令牌格式是否为Bearer模式
3. 确认令牌未被意外删除

#### 数据库操作失败

**症状**：地图或配置更新失败
**可能原因**：
- 输入数据格式不正确
- 数据库连接问题
- 权限不足

**解决步骤**：
1. 检查输入数据的格式和长度
2. 验证数据库连接配置
3. 确认管理员令牌有效

### 错误状态码说明

| 状态码 | 含义 | 可能原因 |
|--------|------|----------|
| 200 | 成功 | 操作执行成功 |
| 400 | 请求错误 | 参数格式不正确或缺失 |
| 401 | 未授权 | 令牌无效或过期 |
| 405 | 方法不允许 | 使用了错误的HTTP方法 |
| 429 | 请求过多 | 超过了速率限制 |
| 500 | 服务器错误 | 服务器内部错误 |

**章节来源**
- [app/api/admin/login/route.ts:17-44](file://app/api/admin/login/route.ts#L17-L44)
- [app/api/admin/maps/route.ts:38-47](file://app/api/admin/maps/route.ts#L38-L47)
- [app/api/admin/settings/route.ts:34-40](file://app/api/admin/settings/route.ts#L34-L40)

## 结论

PEAK-MAP的管理员API端点提供了一个完整、安全且易于使用的后台管理系统。系统的主要优势包括：

1. **安全性**：多重安全防护措施，包括令牌认证、输入验证和速率限制
2. **可靠性**：完善的错误处理和状态码返回机制
3. **可扩展性**：模块化设计，便于功能扩展和维护
4. **易用性**：清晰的API规范和错误信息

建议在生产环境中进一步增强安全措施，如使用持久化存储替代内存存储、实施更严格的访问控制等。

## 附录

### API端点完整规范

#### 认证相关
- `POST /api/admin/login` - 管理员登录
- `POST /api/admin/verify` - 令牌验证

#### 地图管理
- `PUT /api/admin/maps` - 更新地图信息
- `DELETE /api/admin/maps` - 删除地图

#### 站点配置
- `PUT /api/admin/settings` - 更新单个配置
- `POST /api/admin/settings` - 批量更新配置

#### MOD版本管理
- `POST /api/admin/mod-versions` - 创建版本
- `PUT /api/admin/mod-versions` - 更新版本
- `DELETE /api/admin/mod-versions` - 删除版本

### 最佳实践

1. **安全存储**：在生产环境使用加密存储令牌
2. **监控告警**：实施安全事件监控和告警机制
3. **备份策略**：定期备份数据库和配置信息
4. **权限最小化**：遵循最小权限原则分配管理员权限
5. **审计日志**：记录所有管理员操作以便审计

### 实际使用示例

#### 获取管理员令牌
```bash
curl -X POST https://yoursite.com/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"password": "your-admin-password"}'
```

#### 验证管理员令牌
```bash
curl -X POST https://yoursite.com/api/admin/verify \
  -H "Content-Type: application/json" \
  -d '{"token": "your-jwt-token"}'
```

#### 更新地图信息
```bash
curl -X PUT https://yoursite.com/api/admin/maps \
  -H "Authorization: Bearer your-jwt-token" \
  -H "Content-Type: application/json" \
  -d '{"id": "map-id", "name": "New Name", "author": "Author"}'
```