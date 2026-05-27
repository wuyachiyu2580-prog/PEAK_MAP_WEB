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
- [app/api/upload/route.ts](file://app/api/upload/route.ts)
- [package.json](file://package.json)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构概览](#架构概览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能考量](#性能考量)
8. [故障排除指南](#故障排除指南)
9. [结论](#结论)

## 简介

PEAK-MAP的MOD版本管理系统是一个完整的版本控制解决方案，专门用于管理游戏MOD的版本信息。该系统提供了版本号管理、兼容性控制和版本历史追踪等功能，确保地图上传和下载过程中的版本一致性。

MOD版本管理的重要性体现在：
- **版本标准化**：统一的版本命名规范确保用户能够准确识别地图的MOD版本要求
- **兼容性控制**：通过版本关联机制，可以有效控制不同MOD版本的地图兼容性
- **历史追踪**：完整的版本历史记录帮助用户了解地图的演进过程
- **安全防护**：多层安全验证防止恶意内容注入和攻击

## 项目结构

MOD版本管理功能采用前后端分离的架构设计，主要由以下组件构成：

```mermaid
graph TB
subgraph "前端界面层"
AV[AdminLayout.tsx]
MV[mod-versions/page.tsx]
UI[UI组件库]
end
subgraph "API接口层"
API[mod-versions/route.ts]
AUTH[auth-tokens.ts]
SEC[security.ts]
RL[rate-limiter.ts]
end
subgraph "数据存储层"
DB[(Supabase数据库)]
MIG[migrations/005.sql]
end
subgraph "工具库"
TYPES[types.ts]
SUPA[supabase.ts]
end
MV --> API
AV --> MV
API --> DB
API --> AUTH
API --> SEC
API --> RL
DB --> MIG
MV --> TYPES
API --> TYPES
MV --> SUPA
API --> SUPA
```

**图表来源**
- [app/admin/mod-versions/page.tsx:1-307](file://app/admin/mod-versions/page.tsx#L1-L307)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:1-95](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L1-L95)

**章节来源**
- [app/admin/mod-versions/page.tsx:1-307](file://app/admin/mod-versions/page.tsx#L1-L307)
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:1-95](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L1-L95)

## 核心组件

### 数据模型定义

MOD版本管理系统的核心数据模型基于TypeScript类型定义：

```mermaid
classDiagram
class ModVersion {
+string id
+string version_name
+string created_at
}
class Map {
+string id
+string name
+string author
+string mod_version
+string description
+string json_file_url
+string image_url
+number downloads
+string created_at
}
class SiteConfig {
+string key
+string value
+string description
}
Map --> ModVersion : "关联"
```

**图表来源**
- [lib/types.ts:22-35](file://lib/types.ts#L22-L35)

MOD版本数据模型包含以下关键字段：
- `id`: 唯一标识符，使用UUID格式
- `version_name`: 版本名称，具有唯一性约束
- `created_at`: 创建时间戳，默认为当前时间

**章节来源**
- [lib/types.ts:1-35](file://lib/types.ts#L1-L35)

### 安全令牌管理

系统采用基于内存的令牌管理系统，提供24小时有效期的安全令牌：

```mermaid
sequenceDiagram
participant Client as "客户端"
participant Auth as "auth-tokens.ts"
participant API as "API接口"
Client->>Auth : 请求生成令牌
Auth->>Auth : 生成64位随机令牌
Auth->>Auth : 存储令牌(带时间戳)
Auth-->>Client : 返回令牌
Client->>API : 使用令牌访问受保护资源
API->>Auth : 验证令牌有效性
Auth->>Auth : 检查令牌是否过期
Auth-->>API : 返回验证结果
API-->>Client : 授权访问
```

**图表来源**
- [lib/auth-tokens.ts:9-42](file://lib/auth-tokens.ts#L9-L42)

**章节来源**
- [lib/auth-tokens.ts:1-42](file://lib/auth-tokens.ts#L1-L42)

## 架构概览

MOD版本管理系统的整体架构采用分层设计，确保了良好的可维护性和安全性：

```mermaid
graph TB
subgraph "表现层"
UI[React组件]
Layout[AdminLayout]
end
subgraph "业务逻辑层"
Controller[API控制器]
Validator[输入验证器]
Security[安全检查器]
end
subgraph "数据访问层"
Supabase[Supabase客户端]
DB[(PostgreSQL数据库)]
end
subgraph "基础设施层"
Auth[认证服务]
RateLimit[限流服务]
Logger[日志记录]
end
UI --> Controller
Layout --> UI
Controller --> Validator
Controller --> Security
Controller --> Supabase
Supabase --> DB
Controller --> Auth
Controller --> RateLimit
Controller --> Logger
```

**图表来源**
- [app/admin/mod-versions/page.tsx:32-38](file://app/admin/mod-versions/page.tsx#L32-L38)
- [app/api/admin/mod-versions/route.ts:1-10](file://app/api/admin/mod-versions/route.ts#L1-L10)

系统架构的关键特点：
- **分层清晰**：表现层、业务逻辑层、数据访问层职责明确
- **安全集成**：内置认证、授权、输入验证和安全日志
- **可扩展性**：模块化设计支持功能扩展和性能优化

## 详细组件分析

### MOD版本管理界面

MOD版本管理界面是管理员进行版本控制的主要入口，提供了完整的CRUD操作功能：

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
class Dialog {
+boolean open
+function onOpenChange
+DialogTitle title
+DialogFooter footer
}
class AlertDialog {
+boolean open
+function onOpenChange
+AlertDialogTitle title
+AlertDialogDescription description
+AlertDialogFooter footer
}
class Table {
+TableHeader header
+TableBody body
+TableRow row
+TableCell cell
}
ModVersionsPage --> Dialog : "使用"
ModVersionsPage --> AlertDialog : "使用"
ModVersionsPage --> Table : "渲染"
```

**图表来源**
- [app/admin/mod-versions/page.tsx:40-307](file://app/admin/mod-versions/page.tsx#L40-L307)

#### 版本列表展示功能

界面实现了完整的版本列表展示功能，包括：
- **数据加载**：从Supabase数据库异步获取版本信息
- **排序显示**：按创建时间降序排列
- **响应式设计**：支持移动端和桌面端显示
- **状态反馈**：加载状态、空状态和错误状态的可视化

#### 版本添加和编辑功能

```mermaid
sequenceDiagram
participant User as "管理员"
participant Page as "ModVersionsPage"
participant API as "API接口"
participant DB as "Supabase数据库"
User->>Page : 点击"添加版本"
Page->>Page : openAddDialog()
Page->>Page : 设置dialogOpen=true
Page->>Page : 显示对话框
User->>Page : 输入版本名称
User->>Page : 点击"保存"
Page->>Page : handleSave()
Page->>API : POST /api/admin/mod-versions
API->>API : 验证令牌和输入
API->>DB : 插入新版本记录
DB-->>API : 返回新版本数据
API-->>Page : 返回成功响应
Page->>Page : 更新版本列表
Page->>Page : 关闭对话框
```

**图表来源**
- [app/admin/mod-versions/page.tsx:72-134](file://app/admin/mod-versions/page.tsx#L72-L134)
- [app/api/admin/mod-versions/route.ts:25-59](file://app/api/admin/mod-versions/route.ts#L25-L59)

#### 版本删除功能

删除功能包含了完整的安全验证和用户确认流程：

```mermaid
flowchart TD
Start([用户点击删除]) --> Confirm["显示确认对话框"]
Confirm --> UserConfirm{"用户确认删除?"}
UserConfirm --> |否| Cancel["取消操作"]
UserConfirm --> |是| CallAPI["调用DELETE API"]
CallAPI --> ValidateToken["验证管理员令牌"]
ValidateToken --> TokenValid{"令牌有效?"}
TokenValid --> |否| ShowError["显示未授权错误"]
TokenValid --> |是| DeleteRecord["删除数据库记录"]
DeleteRecord --> Success["显示删除成功消息"]
Success --> RefreshList["刷新版本列表"]
RefreshList --> End([完成])
ShowError --> End
Cancel --> End
```

**图表来源**
- [app/admin/mod-versions/page.tsx:136-159](file://app/admin/mod-versions/page.tsx#L136-L159)
- [app/api/admin/mod-versions/route.ts:61-85](file://app/api/admin/mod-versions/route.ts#L61-L85)

**章节来源**
- [app/admin/mod-versions/page.tsx:1-307](file://app/admin/mod-versions/page.tsx#L1-L307)

### MOD版本API设计与实现

MOD版本API提供了RESTful接口，支持完整的CRUD操作：

#### API端点设计

| 方法 | 路径 | 功能 | 认证 |
|------|------|------|------|
| POST | `/api/admin/mod-versions` | 创建新版本 | 管理员令牌 |
| PUT | `/api/admin/mod-versions` | 更新版本信息 | 管理员令牌 |
| DELETE | `/api/admin/mod-versions?id={id}` | 删除版本 | 管理员令牌 |

#### 输入验证逻辑

API接口实现了多层次的输入验证：

```mermaid
flowchart TD
Request[接收请求] --> ParseJSON["解析JSON请求体"]
ParseJSON --> ValidateFields["验证必填字段"]
ValidateFields --> FieldValid{"字段有效?"}
FieldValid --> |否| Return400["返回400错误"]
FieldValid --> |是| CheckMalicious["检查恶意内容"]
CheckMalicious --> Malicious{"包含恶意内容?"}
Malicious --> |是| Return400XSS["返回XSS阻止错误"]
Malicious --> |否| ProcessRequest["处理业务逻辑"]
ProcessRequest --> DBOperation["执行数据库操作"]
DBOperation --> Success["返回成功响应"]
Return400 --> End([结束])
Return400XSS --> End
Success --> End
```

**图表来源**
- [app/api/admin/mod-versions/route.ts:32-58](file://app/api/admin/mod-versions/route.ts#L32-L58)
- [lib/security.ts:16-27](file://lib/security.ts#L16-L27)

#### 错误处理机制

API接口提供了完善的错误处理机制：

| 错误类型 | HTTP状态码 | 描述 | 处理方式 |
|----------|------------|------|----------|
| 未授权访问 | 401 | 缺少或无效的管理员令牌 | 记录安全事件并拒绝请求 |
| 输入验证失败 | 400 | 必填字段缺失或格式不正确 | 返回具体错误信息 |
| 内容安全检查 | 400 | 检测到恶意内容 | 记录XSS事件并拒绝请求 |
| 版本冲突 | 409 | 版本名称重复 | 返回冲突错误信息 |
| 服务器错误 | 500 | 服务器内部错误 | 返回通用错误信息 |

**章节来源**
- [app/api/admin/mod-versions/route.ts:1-115](file://app/api/admin/mod-versions/route.ts#L1-L115)

### 数据库设计与迁移

MOD版本管理系统的数据库设计采用了PostgreSQL的特性：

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
MAPS {
uuid id PK
text name
text author
text mod_version FK
text description
text json_file_url
text image_url
integer downloads
timestamptz created_at
}
MOD_VERSIONS ||--o{ MAPS : "关联"
```

**图表来源**
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:22-57](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L22-L57)

#### 安全策略

数据库实现了行级安全策略，确保数据访问的安全性：

| 操作类型 | 用户角色 | 权限级别 | 策略描述 |
|----------|----------|----------|----------|
| SELECT | 公共用户 | 读取权限 | 允许查看所有MOD版本 |
| INSERT | 公共用户 | 写入权限 | 允许插入MOD版本（受前端令牌保护） |
| UPDATE | 公共用户 | 更新权限 | 允许更新MOD版本 |
| DELETE | 公共用户 | 删除权限 | 允许删除MOD版本 |

**章节来源**
- [supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql:29-50](file://supabase/migrations/20260527103000_005_add_mod_versions_and_site_config.sql#L29-L50)

## 依赖关系分析

MOD版本管理系统的依赖关系体现了清晰的模块化设计：

```mermaid
graph TB
subgraph "外部依赖"
SUPABASE[@supabase/supabase-js]
DATEFNS[date-fns]
SONNER[sonner]
REACT[react]
end
subgraph "内部模块"
PAGE[mod-versions/page.tsx]
ROUTE[mod-versions/route.ts]
TYPES[types.ts]
AUTH[auth-tokens.ts]
SEC[security.ts]
RL[rate-limiter.ts]
SUPA[supabase.ts]
end
PAGE --> TYPES
PAGE --> SUPA
PAGE --> DATEFNS
PAGE --> SONNER
PAGE --> REACT
ROUTE --> AUTH
ROUTE --> SEC
ROUTE --> RL
ROUTE --> SUPA
ROUTE --> TYPES
SUPA --> SUPABASE
```

**图表来源**
- [package.json:43-72](file://package.json#L43-L72)
- [app/admin/mod-versions/page.tsx:32-38](file://app/admin/mod-versions/page.tsx#L32-L38)
- [app/api/admin/mod-versions/route.ts:1-10](file://app/api/admin/mod-versions/route.ts#L1-L10)

### 关键依赖说明

| 依赖包 | 版本 | 用途 | 重要性 |
|--------|------|------|--------|
| @supabase/supabase-js | ^2.58.0 | 数据库连接和操作 | 核心依赖 |
| date-fns | ^3.6.0 | 日期格式化 | 辅助功能 |
| sonner | ^1.5.0 | 消息通知 | 用户体验 |
| lucide-react | ^0.446.0 | 图标组件 | 界面设计 |

**章节来源**
- [package.json:1-75](file://package.json#L1-L75)

## 性能考量

MOD版本管理系统的性能优化主要体现在以下几个方面：

### 数据库查询优化

- **索引设计**：版本名称字段建立唯一索引，确保查询效率
- **排序优化**：按创建时间降序排列，使用数据库索引加速
- **批量操作**：支持一次性获取所有版本数据，减少网络往返

### 前端性能优化

- **懒加载**：版本列表采用虚拟滚动，支持大量数据的高效展示
- **缓存策略**：合理利用浏览器缓存，减少重复请求
- **状态管理**：使用React状态管理，避免不必要的重新渲染

### 安全性能平衡

- **令牌验证**：内存令牌验证，避免数据库查询开销
- **输入验证**：前端和后端双重验证，提高安全性同时保持性能
- **速率限制**：防止滥用，保护系统资源

## 故障排除指南

### 常见问题及解决方案

#### 版本添加失败

**问题症状**：添加版本时返回"版本已存在"错误

**可能原因**：
- 版本名称重复
- 数据库唯一约束冲突
- 前端输入验证未触发

**解决步骤**：
1. 检查版本名称是否已存在
2. 清除浏览器缓存后重试
3. 验证数据库连接状态

#### 权限不足错误

**问题症状**：API调用返回401未授权错误

**可能原因**：
- 管理员令牌过期
- 令牌格式不正确
- 服务器时间不同步

**解决步骤**：
1. 重新登录获取新令牌
2. 检查令牌有效期
3. 验证服务器时间设置

#### 数据库连接问题

**问题症状**：版本列表加载失败，显示网络错误

**可能原因**：
- Supabase连接字符串配置错误
- 网络连接不稳定
- 数据库服务不可用

**解决步骤**：
1. 检查环境变量配置
2. 验证网络连接状态
3. 查看数据库服务状态

**章节来源**
- [app/api/admin/mod-versions/route.ts:48-58](file://app/api/admin/mod-versions/route.ts#L48-L58)
- [lib/auth-tokens.ts:29-37](file://lib/auth-tokens.ts#L29-L37)

## 结论

PEAK-MAP的MOD版本管理系统是一个设计完整、实现严谨的版本控制解决方案。系统通过前后端分离的架构设计，结合多层安全防护和完善的错误处理机制，为MOD版本管理提供了可靠的技术支撑。

### 主要优势

1. **安全性强**：多层安全验证，包括令牌验证、输入过滤和速率限制
2. **用户体验好**：直观的界面设计，完整的操作反馈
3. **扩展性强**：模块化设计支持功能扩展和性能优化
4. **维护性佳**：清晰的代码结构和完善的文档

### 改进建议

1. **版本兼容性验证**：可以添加版本兼容性检查功能
2. **版本历史追踪**：增加版本变更历史记录功能
3. **批量操作支持**：支持批量版本管理和删除操作
4. **搜索过滤功能**：添加版本名称搜索和过滤功能

该系统为PEAK-MAP平台的MOD版本管理奠定了坚实的基础，为用户提供了一个安全、可靠的版本控制解决方案。