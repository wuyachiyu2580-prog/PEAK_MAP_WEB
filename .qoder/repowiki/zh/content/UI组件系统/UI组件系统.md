# UI组件系统

<cite>
**本文引用的文件**
- [AdminLayout.tsx](file://components/AdminLayout.tsx)
- [MapCard.tsx](file://components/MapCard.tsx)
- [UploadModal.tsx](file://components/UploadModal.tsx)
- [Pagination.tsx](file://components/Pagination.tsx)
- [button.tsx](file://components/ui/button.tsx)
- [dialog.tsx](file://components/ui/dialog.tsx)
- [card.tsx](file://components/ui/card.tsx)
- [input.tsx](file://components/ui/input.tsx)
- [select.tsx](file://components/ui/select.tsx)
- [types.ts](file://lib/types.ts)
- [AuthContext.tsx](file://contexts/AuthContext.tsx)
- [SiteConfigContext.tsx](file://contexts/SiteConfigContext.tsx)
- [tailwind.config.ts](file://tailwind.config.ts)
- [globals.css](file://app/globals.css)
- [components.json](file://components.json)
- [package.json](file://package.json)
- [utils.ts](file://lib/utils.ts)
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
10. [附录](#附录)

## 简介
本文件系统化梳理 PEAK-MAP 的 UI 组件体系，重点覆盖自定义组件与 Radix UI 集成、Tailwind CSS 主题与样式规范、可访问性支持、组件组合与最佳实践。内容面向开发者与设计人员，既提供代码级细节，也给出可操作的使用建议。

## 项目结构
- 组件分层清晰：基础 UI 组件位于 components/ui，业务组件位于 components，类型定义在 lib，上下文在 contexts。
- 样式系统采用 Tailwind CSS，通过 CSS 变量与暗色模式类实现主题切换。
- 基础组件基于 Radix UI，确保无障碍与跨浏览器一致性；自定义组件在此基础上进行语义化与视觉增强。

```mermaid
graph TB
subgraph "应用层"
A["页面与布局<br/>app/layout.tsx / app/page.tsx"]
B["管理端布局<br/>components/AdminLayout.tsx"]
C["地图卡片<br/>components/MapCard.tsx"]
D["上传模态框<br/>components/UploadModal.tsx"]
E["分页组件<br/>components/Pagination.tsx"]
end
subgraph "UI 组件库"
U1["按钮 Button<br/>components/ui/button.tsx"]
U2["对话框 Dialog<br/>components/ui/dialog.tsx"]
U3["卡片 Card<br/>components/ui/card.tsx"]
U4["输入框 Input<br/>components/ui/input.tsx"]
U5["选择器 Select<br/>components/ui/select.tsx"]
end
subgraph "上下文与类型"
X1["认证上下文<br/>contexts/AuthContext.tsx"]
X2["站点配置上下文<br/>contexts/SiteConfigContext.tsx"]
T1["类型定义<br/>lib/types.ts"]
end
subgraph "样式与配置"
S1["Tailwind 配置<br/>tailwind.config.ts"]
S2["全局样式<br/>app/globals.css"]
S3["组件别名配置<br/>components.json"]
end
A --> B
B --> C
B --> D
B --> E
C --> U3
C --> U1
D --> U2
D --> U4
D --> U5
D --> X2
B --> X1
D --> X2
C --> T1
D --> T1
S1 --> S2
S3 --> U1
S3 --> U2
S3 --> U3
S3 --> U4
S3 --> U5
```

**图表来源**
- [AdminLayout.tsx:1-167](file://components/AdminLayout.tsx#L1-L167)
- [MapCard.tsx:1-118](file://components/MapCard.tsx#L1-L118)
- [UploadModal.tsx:1-336](file://components/UploadModal.tsx#L1-L336)
- [Pagination.tsx:1-97](file://components/Pagination.tsx#L1-L97)
- [button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [select.tsx:1-161](file://components/ui/select.tsx#L1-L161)
- [AuthContext.tsx:1-95](file://contexts/AuthContext.tsx#L1-L95)
- [SiteConfigContext.tsx:1-73](file://contexts/SiteConfigContext.tsx#L1-L73)
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [globals.css:1-83](file://app/globals.css#L1-L83)
- [components.json:1-21](file://components.json#L1-L21)

**章节来源**
- [AdminLayout.tsx:1-167](file://components/AdminLayout.tsx#L1-L167)
- [MapCard.tsx:1-118](file://components/MapCard.tsx#L1-L118)
- [UploadModal.tsx:1-336](file://components/UploadModal.tsx#L1-L336)
- [Pagination.tsx:1-97](file://components/Pagination.tsx#L1-L97)
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [globals.css:1-83](file://app/globals.css#L1-L83)
- [components.json:1-21](file://components.json#L1-L21)

## 核心组件
- 自定义组件
  - MapCard：展示地图卡片，包含封面图、标题、作者、描述、下载次数与时间戳，并提供下载能力。
  - UploadModal：上传地图的表单模态框，支持 JSON 与图片文件校验、MOD 版本选择、提交到服务端。
  - AdminLayout：管理端布局，包含导航、登录/登出、面包屑风格的头部区域。
  - Pagination：分页组件，支持省略号与页码跳转。
- 基于 Radix UI 的基础组件
  - Button、Dialog、Card、Input、Select 等，均通过 Variance Authority 与 Tailwind 类组合实现一致的外观与交互。

**章节来源**
- [MapCard.tsx:1-118](file://components/MapCard.tsx#L1-L118)
- [UploadModal.tsx:1-336](file://components/UploadModal.tsx#L1-L336)
- [AdminLayout.tsx:1-167](file://components/AdminLayout.tsx#L1-L167)
- [Pagination.tsx:1-97](file://components/Pagination.tsx#L1-L97)
- [button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [select.tsx:1-161](file://components/ui/select.tsx#L1-L161)

## 架构总览
- 组件分层
  - 基础层：components/ui（Radix UI 包装与变体）
  - 业务层：components（业务组件）
  - 应用层：app（页面与布局）
- 数据流
  - UploadModal 通过服务端上传接口提交数据，返回后触发回调刷新列表。
  - MapCard 调用下载代理接口，服务端负责限流与计数更新。
  - AdminLayout 使用 AuthContext 控制登录状态与路由导航。
  - UploadModal 使用 SiteConfigContext 获取站点提示文案。
- 样式与主题
  - Tailwind CSS 通过 CSS 变量与暗色模式类实现主题切换，Radix UI 动画插件提供过渡效果。

```mermaid
sequenceDiagram
participant 用户 as "用户"
participant 布局 as "AdminLayout"
participant 认证 as "AuthContext"
participant 模态框 as "UploadModal"
participant 服务端 as "Next.js API"
用户->>布局 : 打开管理端
布局->>认证 : 检查登录状态
认证-->>布局 : 返回状态
用户->>模态框 : 打开上传弹窗
模态框->>服务端 : 提交表单(含文件)
服务端-->>模态框 : 返回结果
模态框-->>用户 : 成功/失败提示
模态框-->>布局 : 触发刷新回调
```

**图表来源**
- [AdminLayout.tsx:31-99](file://components/AdminLayout.tsx#L31-L99)
- [AuthContext.tsx:53-73](file://contexts/AuthContext.tsx#L53-L73)
- [UploadModal.tsx:113-156](file://components/UploadModal.tsx#L113-L156)

## 详细组件分析

### MapCard 组件
- 功能特性
  - 展示地图封面图、名称、作者、描述、MOD 版本徽标、下载次数与创建日期。
  - 提供下载按钮，调用服务端下载代理，处理 429 限流与错误提示。
  - 图片懒加载与悬停缩放动画，卡片悬停边框与阴影变化。
- 关键实现点
  - 使用 Card/CardHeader/CardContent/CardFooter 组织结构。
  - 使用 date-fns 格式化时间，locale 为 zhCN。
  - 使用 sonner 进行 Toast 提示。
- 可访问性
  - 图片提供 alt 文本；按钮具备禁用状态反馈。
- 性能
  - 图片使用 Next.js Image，自动优化尺寸与格式。
  - 下载前检查防抖，避免重复点击。

```mermaid
flowchart TD
Start(["进入 MapCard"]) --> Render["渲染卡片内容"]
Render --> Click{"点击下载？"}
Click --> |否| End["结束"]
Click --> |是| CheckBusy{"是否正在下载？"}
CheckBusy --> |是| End
CheckBusy --> |否| Fetch["调用 /api/download/{id}"]
Fetch --> Resp{"响应状态"}
Resp --> |429| Throttled["提示过于频繁"]
Resp --> |非2xx| Error["捕获异常并提示"]
Resp --> |2xx| Blob["获取Blob并触发下载"]
Blob --> Count["下载计数+1"]
Throttled --> End
Error --> End
Count --> End
```

**图表来源**
- [MapCard.tsx:23-60](file://components/MapCard.tsx#L23-L60)

**章节来源**
- [MapCard.tsx:1-118](file://components/MapCard.tsx#L1-L118)
- [card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [types.ts:1-35](file://lib/types.ts#L1-L35)

### UploadModal 组件
- 功能特性
  - 表单字段：名称、作者、MOD 版本（下拉或输入）、描述、JSON 文件、封面图片。
  - 文件校验：大小限制、扩展名与 MIME 类型限制。
  - 服务端上传：通过 FormData 提交，统一由 /api/upload 处理。
  - 动态 MOD 版本：首次打开时从 Supabase 拉取版本列表。
  - 提示文案：来自 SiteConfigContext 的动态配置。
- 关键实现点
  - 使用 Dialog、Input、Textarea、Select 组合。
  - 使用 lucide-react 图标与 sonner 提示。
  - 表单必填项校验与错误提示。
- 可访问性
  - 表单标签与输入框关联；关闭按钮包含 sr-only 文本。
- 安全与合规
  - 上传流程走服务端接口，前端仅做基础校验。

```mermaid
sequenceDiagram
participant 用户 as "用户"
participant 模态框 as "UploadModal"
participant 验证 as "客户端校验"
participant 服务端 as "/api/upload"
participant 存储 as "Supabase/存储"
用户->>模态框 : 填写表单并点击上传
模态框->>验证 : 校验必填项与文件大小/类型
验证-->>模态框 : 通过/失败
模态框->>服务端 : POST FormData
服务端->>存储 : 写入文件与元数据
存储-->>服务端 : 结果
服务端-->>模态框 : 返回结果
模态框-->>用户 : 成功/失败提示
```

**图表来源**
- [UploadModal.tsx:113-156](file://components/UploadModal.tsx#L113-L156)
- [select.tsx:1-161](file://components/ui/select.tsx#L1-L161)
- [input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [SiteConfigContext.tsx:27-48](file://contexts/SiteConfigContext.tsx#L27-L48)

**章节来源**
- [UploadModal.tsx:1-336](file://components/UploadModal.tsx#L1-L336)
- [dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [select.tsx:1-161](file://components/ui/select.tsx#L1-L161)
- [input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [SiteConfigContext.tsx:1-73](file://contexts/SiteConfigContext.tsx#L1-L73)
- [types.ts:22-26](file://lib/types.ts#L22-L26)

### AdminLayout 组件
- 功能特性
  - 管理端入口：未登录时显示登录表单；已登录时显示顶部导航与主内容区。
  - 导航项：地图管理、MOD 版本、网站设置。
  - 登录/登出：调用 AuthContext 的 login/logout。
  - 加载态：登录中与初始化中显示旋转指示器。
- 关键实现点
  - 使用 Button、Input、Link、图标集合构建界面。
  - 使用 toast 提示错误信息。
  - 路由高亮：根据 pathname 判断当前激活项。
- 可访问性
  - 按钮具备禁用态；图标按钮包含 sr-only 文本。

```mermaid
flowchart TD
Start(["进入 AdminLayout"]) --> CheckAuth{"是否已登录？"}
CheckAuth --> |否| ShowLogin["渲染登录表单"]
CheckAuth --> |是| ShowNav["渲染导航与主内容"]
ShowLogin --> Submit{"提交密码？"}
Submit --> |成功| ShowNav
Submit --> |失败| Toast["提示错误"]
Toast --> ShowLogin
ShowNav --> Logout{"点击退出？"}
Logout --> Clear["清除token并重置状态"]
Clear --> ShowLogin
```

**图表来源**
- [AdminLayout.tsx:31-99](file://components/AdminLayout.tsx#L31-L99)
- [AuthContext.tsx:53-79](file://contexts/AuthContext.tsx#L53-L79)

**章节来源**
- [AdminLayout.tsx:1-167](file://components/AdminLayout.tsx#L1-L167)
- [button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [AuthContext.tsx:1-95](file://contexts/AuthContext.tsx#L1-L95)

### Pagination 组件
- 功能特性
  - 支持省略号“...”折叠中间页码，最多显示 5 个页码块。
  - 上一页/下一页与页码按钮，当前页高亮。
- 关键实现点
  - 计算页码序列，根据当前页动态插入省略号。
  - 使用 Button 组件保持一致风格。
- 可访问性
  - 按钮具备禁用态与点击事件。

**章节来源**
- [Pagination.tsx:1-97](file://components/Pagination.tsx#L1-L97)
- [button.tsx:1-57](file://components/ui/button.tsx#L1-L57)

## 依赖关系分析
- 组件依赖
  - MapCard 依赖 Card、Button、date-fns、sonner、Next.js Image。
  - UploadModal 依赖 Dialog、Input、Textarea、Select、lucide-react、sonner、Supabase。
  - AdminLayout 依赖 Button、Input、Link、AuthContext、toast。
  - Pagination 依赖 Button。
- 样式与主题
  - Tailwind CSS 通过 CSS 变量与暗色模式类实现主题切换。
  - 组件别名配置 components.json 指向 @/components、@/lib 等路径，便于统一导入。
- 外部依赖
  - Radix UI 提供无障碍基础；class-variance-authority 实现变体；tailwind-merge 合并类名；date-fns 本地化格式化；sonner 全局提示。

```mermaid
graph LR
MC["MapCard"] --> UI_Card["Card"]
MC --> UI_Button["Button"]
MC --> DateFns["date-fns(zhCN)"]
MC --> Sonner["sonner"]
UM["UploadModal"] --> UI_Dialog["Dialog"]
UM --> UI_Input["Input"]
UM --> UI_Textarea["Textarea"]
UM --> UI_Select["Select"]
UM --> Supabase["Supabase"]
UM --> Sonner
AL["AdminLayout"] --> UI_Button
AL --> UI_Input
AL --> Auth["AuthContext"]
P["Pagination"] --> UI_Button
Btn["Button"] --> CVA["class-variance-authority"]
Btn --> Utils["lib/utils"]
Dialog["Dialog"] --> Radix["Radix UI"]
Card["Card"] --> Radix
Select["Select"] --> Radix
```

**图表来源**
- [MapCard.tsx:1-118](file://components/MapCard.tsx#L1-L118)
- [UploadModal.tsx:1-336](file://components/UploadModal.tsx#L1-L336)
- [AdminLayout.tsx:1-167](file://components/AdminLayout.tsx#L1-L167)
- [Pagination.tsx:1-97](file://components/Pagination.tsx#L1-L97)
- [button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [select.tsx:1-161](file://components/ui/select.tsx#L1-L161)
- [utils.ts:1-7](file://lib/utils.ts#L1-L7)
- [package.json:12-75](file://package.json#L12-L75)

**章节来源**
- [package.json:12-75](file://package.json#L12-L75)
- [components.json:1-21](file://components.json#L1-L21)
- [utils.ts:1-7](file://lib/utils.ts#L1-L7)

## 性能考量
- 图像优化：MapCard 使用 Next.js Image，自动按需生成合适尺寸与格式，减少带宽与渲染压力。
- 事件节流：MapCard 在下载过程中禁用按钮，避免重复请求。
- 懒加载与滚动：Select 使用 Radix Portal 与滚动条组件，避免阻塞主文档流。
- 样式合并：lib/utils 中使用 twMerge 合并 Tailwind 类，减少冲突与冗余样式。
- 动画与过渡：Tailwind 动画插件与 Radix 动画配合，保证流畅体验但不牺牲性能。

[本节为通用性能建议，无需特定文件引用]

## 故障排查指南
- 登录失败
  - 现象：登录后提示错误。
  - 排查：确认 /api/admin/login 返回 token；检查 AuthContext 是否持久化到 sessionStorage；确认 /api/admin/verify 能正常校验。
- 上传失败
  - 现象：上传后提示失败或文件未保存。
  - 排查：检查 /api/upload 的请求体与响应；确认文件大小与类型限制；查看 Supabase 存储权限。
- 下载失败
  - 现象：点击下载无响应或报错。
  - 排查：检查 /api/download/{id} 的响应状态；确认服务端限流逻辑；查看客户端错误提示。
- 样式异常
  - 现象：组件颜色或间距不符合预期。
  - 排查：确认 tailwind.config.ts 的变量与动画扩展；检查 app/globals.css 的 CSS 变量；核对 components.json 的别名与 tailwind.css 引入顺序。

**章节来源**
- [AuthContext.tsx:32-51](file://contexts/AuthContext.tsx#L32-L51)
- [UploadModal.tsx:135-156](file://components/UploadModal.tsx#L135-L156)
- [MapCard.tsx:23-60](file://components/MapCard.tsx#L23-L60)
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [globals.css:1-83](file://app/globals.css#L1-L83)
- [components.json:1-21](file://components.json#L1-L21)

## 结论
PEAK-MAP 的 UI 组件系统以 Radix UI 为基础，结合 Tailwind CSS 的原子化样式与组件变体机制，实现了高可维护性与一致性的视觉语言。自定义组件在业务层面提供了明确的职责边界与良好的可访问性支持。通过上下文与服务端接口的配合，组件间协作清晰、职责分离合理，适合进一步扩展与迭代。

[本节为总结性内容，无需特定文件引用]

## 附录

### 基于 Radix UI 的组件属性与事件
- Button
  - 属性：variant（default/outline/ghost/secondary/link 等）、size（default/sm/lg/icon）、asChild、disabled、className 等。
  - 事件：onClick、onFocus、onBlur 等原生事件透传。
- Dialog
  - 属性：open、onOpenChange、className 等。
  - 事件：关闭按钮包含 sr-only 文本，满足可访问性要求。
- Card
  - 结构：Card/CardHeader/CardTitle/CardDescription/CardContent/CardFooter。
- Select
  - 属性：value、onValueChange、placeholder、disabled 等。
  - 事件：选中项变更触发回调。

**章节来源**
- [button.tsx:36-57](file://components/ui/button.tsx#L36-L57)
- [dialog.tsx:17-54](file://components/ui/dialog.tsx#L17-L54)
- [card.tsx:5-87](file://components/ui/card.tsx#L5-L87)
- [select.tsx:15-161](file://components/ui/select.tsx#L15-L161)

### Tailwind CSS 主题与样式规范
- 主题变量
  - 通过 app/globals.css 定义 CSS 变量，支持明/暗两套配色。
  - tailwind.config.ts 使用 hsl 变量与动画扩展，统一组件色板。
- 样式覆盖
  - 使用 lib/utils 的 cn 合并类，优先覆盖默认样式。
  - 组件内部通过 className 注入主题色与圆角变量。
- 响应式设计
  - 组件内广泛使用 sm:、md:、lg: 前缀实现断点适配。

**章节来源**
- [tailwind.config.ts:10-89](file://tailwind.config.ts#L10-L89)
- [globals.css:19-83](file://app/globals.css#L19-L83)
- [utils.ts:4-6](file://lib/utils.ts#L4-L6)

### 可访问性支持
- 键盘导航
  - Button、Select、Dialog 等组件基于 Radix UI，天然支持键盘操作与焦点管理。
- 屏幕阅读器
  - Dialog 关闭按钮包含 sr-only 文本；Select、Button 等提供语义化标签与状态反馈。
- ARIA 属性
  - 组件通过 Radix UI 的数据属性与语义化标签实现无障碍状态同步。

**章节来源**
- [dialog.tsx:47-50](file://components/ui/dialog.tsx#L47-L50)
- [select.tsx:118-133](file://components/ui/select.tsx#L118-L133)
- [button.tsx:42-52](file://components/ui/button.tsx#L42-L52)

### 组件使用示例与最佳实践
- 使用 MapCard
  - 传入 Map 类型对象；处理下载失败与限流提示；注意图片占位与懒加载。
- 使用 UploadModal
  - 必填字段与文件校验在提交前完成；上传成功后重置表单并关闭弹窗；监听 onSuccess 刷新列表。
- 使用 AdminLayout
  - 在根布局中包裹 AuthProvider；根据 pathname 高亮导航；处理登录/登出状态。
- 使用 Pagination
  - 传入 currentPage、totalPages 与 onPageChange；避免不必要的重渲染。

**章节来源**
- [MapCard.tsx:19-60](file://components/MapCard.tsx#L19-L60)
- [UploadModal.tsx:38-76](file://components/UploadModal.tsx#L38-L76)
- [AdminLayout.tsx:31-99](file://components/AdminLayout.tsx#L31-L99)
- [Pagination.tsx:12-45](file://components/Pagination.tsx#L12-L45)