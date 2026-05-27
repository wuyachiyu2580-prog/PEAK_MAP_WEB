# UI组件库

<cite>
**本文引用的文件**
- [components/ui/button.tsx](file://components/ui/button.tsx)
- [components/ui/card.tsx](file://components/ui/card.tsx)
- [components/ui/input.tsx](file://components/ui/input.tsx)
- [components/ui/dialog.tsx](file://components/ui/dialog.tsx)
- [components/ui/form.tsx](file://components/ui/form.tsx)
- [components/ui/label.tsx](file://components/ui/label.tsx)
- [components/ui/textarea.tsx](file://components/ui/textarea.tsx)
- [components/ui/badge.tsx](file://components/ui/badge.tsx)
- [components/ui/avatar.tsx](file://components/ui/avatar.tsx)
- [components/ui/skeleton.tsx](file://components/ui/skeleton.tsx)
- [lib/utils.ts](file://lib/utils.ts)
- [tailwind.config.ts](file://tailwind.config.ts)
- [components.json](file://components.json)
- [app/globals.css](file://app/globals.css)
</cite>

## 目录
1. [简介](#简介)
2. [项目结构](#项目结构)
3. [核心组件](#核心组件)
4. [架构总览](#架构总览)
5. [详细组件分析](#详细组件分析)
6. [依赖关系分析](#依赖关系分析)
7. [性能与可访问性](#性能与可访问性)
8. [主题系统与样式覆盖](#主题系统与样式覆盖)
9. [组合使用与最佳实践](#组合使用与最佳实践)
10. [故障排查指南](#故障排查指南)
11. [结论](#结论)

## 简介
本文件为 PEAK-MAP 项目的 UI 组件库文档，聚焦于基于 Radix UI 的组件体系，涵盖 button 按钮、card 卡片、input 输入框、dialog 对话框、form 表单等基础 UI 组件。文档从设计规范、属性接口、样式定制、无障碍支持、组合模式、主题系统与样式覆盖、响应式与跨浏览器兼容性等方面进行系统化说明，并提供使用示例与最佳实践指引。

## 项目结构
组件库采用按功能模块化的组织方式，核心组件位于 components/ui 目录下，统一通过工具函数合并 Tailwind CSS 类名，配合主题变量与暗色模式策略实现一致的视觉与交互体验。

```mermaid
graph TB
subgraph "组件层"
BTN["button.tsx"]
CARD["card.tsx"]
INPUT["input.tsx"]
DIALOG["dialog.tsx"]
FORM["form.tsx"]
LABEL["label.tsx"]
TEXTAREA["textarea.tsx"]
BADGE["badge.tsx"]
AVATAR["avatar.tsx"]
SKELETON["skeleton.tsx"]
end
subgraph "工具与配置"
UTILS["lib/utils.ts"]
TWCFG["tailwind.config.ts"]
GLOB["app/globals.css"]
CFGJSON["components.json"]
end
BTN --> UTILS
CARD --> UTILS
INPUT --> UTILS
DIALOG --> UTILS
FORM --> UTILS
LABEL --> UTILS
TEXTAREA --> UTILS
BADGE --> UTILS
AVATAR --> UTILS
SKELETON --> UTILS
UTILS --> TWCFG
TWCFG --> GLOB
CFGJSON --> UTILS
```

图表来源
- [components/ui/button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [components/ui/card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [components/ui/input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)
- [components/ui/label.tsx:1-27](file://components/ui/label.tsx#L1-L27)
- [components/ui/textarea.tsx:1-25](file://components/ui/textarea.tsx#L1-L25)
- [components/ui/badge.tsx:1-37](file://components/ui/badge.tsx#L1-L37)
- [components/ui/avatar.tsx:1-51](file://components/ui/avatar.tsx#L1-L51)
- [components/ui/skeleton.tsx:1-16](file://components/ui/skeleton.tsx#L1-L16)
- [lib/utils.ts:1-7](file://lib/utils.ts#L1-L7)
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [app/globals.css:1-83](file://app/globals.css#L1-L83)
- [components.json:1-21](file://components.json#L1-L21)

章节来源
- [components/ui/button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [components/ui/card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [components/ui/input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)
- [components/ui/label.tsx:1-27](file://components/ui/label.tsx#L1-L27)
- [components/ui/textarea.tsx:1-25](file://components/ui/textarea.tsx#L1-L25)
- [components/ui/badge.tsx:1-37](file://components/ui/badge.tsx#L1-L37)
- [components/ui/avatar.tsx:1-51](file://components/ui/avatar.tsx#L1-L51)
- [components/ui/skeleton.tsx:1-16](file://components/ui/skeleton.tsx#L1-L16)
- [lib/utils.ts:1-7](file://lib/utils.ts#L1-L7)
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [components.json:1-21](file://components.json#L1-L21)
- [app/globals.css:1-83](file://app/globals.css#L1-L83)

## 核心组件
本节概述关键组件的设计目标与通用能力：
- 可组合性：大量组件支持 asChild 模式，允许将语义标签渲染为任意元素，便于无障碍与 SEO。
- 变体系统：通过 class-variance-authority 提供变体与尺寸控制，统一风格与状态。
- 无障碍：遵循 Radix UI 的无障碍约定，如隐藏文本、aria-* 属性、键盘导航与焦点管理。
- 主题适配：基于 Tailwind CSS 变量与暗色模式，确保在不同主题下保持一致的对比度与可读性。

章节来源
- [components/ui/button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)
- [lib/utils.ts:1-7](file://lib/utils.ts#L1-L7)

## 架构总览
以下图展示组件库与工具、配置之间的关系，以及组件间常见的组合模式（如表单字段、卡片布局、对话框容器）。

```mermaid
graph TB
subgraph "组件"
Btn["Button"]
Card["Card<br/>CardHeader/CardTitle/CardDescription/CardContent/CardFooter"]
Input["Input"]
Textarea["Textarea"]
Label["Label"]
Dialog["Dialog<br/>DialogTrigger/DialogPortal/DialogOverlay/DialogContent/DialogHeader/DialogFooter/DialogTitle/DialogDescription"]
Form["Form/FormProvider<br/>FormField/FormItem/FormLabel/FormControl/FormDescription/FormMessage"]
Badge["Badge"]
Avatar["Avatar/A AvatarImage/A AvatarFallback"]
Skeleton["Skeleton"]
end
subgraph "工具与配置"
Utils["cn 合并类名"]
TW["Tailwind 变量与主题"]
CSS["全局样式与暗色模式"]
Cfg["组件别名与 Tailwind 配置"]
end
Btn --> Utils
Card --> Utils
Input --> Utils
Textarea --> Utils
Label --> Utils
Dialog --> Utils
Form --> Utils
Badge --> Utils
Avatar --> Utils
Skeleton --> Utils
Utils --> TW
TW --> CSS
Cfg --> Utils
```

图表来源
- [components/ui/button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [components/ui/card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [components/ui/input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [components/ui/textarea.tsx:1-25](file://components/ui/textarea.tsx#L1-L25)
- [components/ui/label.tsx:1-27](file://components/ui/label.tsx#L1-L27)
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)
- [components/ui/badge.tsx:1-37](file://components/ui/badge.tsx#L1-L37)
- [components/ui/avatar.tsx:1-51](file://components/ui/avatar.tsx#L1-L51)
- [components/ui/skeleton.tsx:1-16](file://components/ui/skeleton.tsx#L1-L16)
- [lib/utils.ts:1-7](file://lib/utils.ts#L1-L7)
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [app/globals.css:1-83](file://app/globals.css#L1-L83)
- [components.json:1-21](file://components.json#L1-L21)

## 详细组件分析

### Button 按钮
- 设计规范
  - 默认圆角、紧凑内边距，支持多种语义变体（默认、破坏性、描边、次级、幽灵、链接）与尺寸（默认、小、大、图标）。
  - 聚焦态具备可见的环形轮廓，禁用态半透明且不可交互。
- 属性接口
  - 继承原生 button 属性，并扩展 variant、size、asChild。
  - 支持透传所有 HTMLButtonElement 属性。
- 样式定制
  - 使用变体与尺寸映射生成基类，再由 cn 合并用户自定义类名，保证覆盖顺序合理。
- 无障碍支持
  - 通过 asChild 渲染为非 button 元素时，仍保留语义与交互行为；聚焦态与键盘可用性由 Radix 与原生语义共同保障。
- 组合模式
  - 常与 DialogTrigger、Form 提交按钮组合；可与 Badge、Avatar 等装饰元素组合形成复合按钮。

```mermaid
classDiagram
class Button {
+variant : "default|destructive|outline|secondary|ghost|link"
+size : "default|sm|lg|icon"
+asChild : boolean
+className : string
}
class Variants {
+default
+destructive
+outline
+secondary
+ghost
+link
+size_default
+size_sm
+size_lg
+size_icon
}
Button --> Variants : "使用变体/尺寸"
```

图表来源
- [components/ui/button.tsx:7-34](file://components/ui/button.tsx#L7-L34)

章节来源
- [components/ui/button.tsx:1-57](file://components/ui/button.tsx#L1-L57)

### Card 卡片
- 设计规范
  - 标准卡片容器，支持头部、标题、描述、内容区、底部区域，内部使用语义化标签与一致间距。
- 属性接口
  - 所有子组件均继承对应 HTML 容器的属性类型，支持 className 透传。
- 样式定制
  - 通过 cn 合并用户类名，可调整内边距、圆角、阴影与背景色。
- 无障碍支持
  - 标题使用 h3，描述使用段落，保持层次清晰；建议在复杂卡片中补充 aria-* 属性以增强上下文。
- 组合模式
  - 常与 Button、Badge、Avatar 组合用于信息展示与操作入口；可嵌套表格、图表等复杂内容。

```mermaid
classDiagram
class Card {
+HTMLDivElement
+className : string
}
class CardHeader {
+HTMLDivElement
+className : string
}
class CardTitle {
+HTMLHeadingElement
+className : string
}
class CardDescription {
+HTMLParagraphElement
+className : string
}
class CardContent {
+HTMLDivElement
+className : string
}
class CardFooter {
+HTMLDivElement
+className : string
}
Card --> CardHeader
Card --> CardTitle
Card --> CardDescription
Card --> CardContent
Card --> CardFooter
```

图表来源
- [components/ui/card.tsx:5-86](file://components/ui/card.tsx#L5-L86)

章节来源
- [components/ui/card.tsx:1-87](file://components/ui/card.tsx#L1-L87)

### Input 输入框
- 设计规范
  - 统一高度、圆角、边框与占位符颜色；聚焦态具备环形轮廓；禁用态半透明。
- 属性接口
  - 继承原生 input 属性，支持 type、className 等。
- 样式定制
  - 通过 cn 合并用户类名，可微调尺寸、字体与对齐。
- 无障碍支持
  - 与 FormLabel 或原生 label 关联，确保屏幕阅读器可正确朗读。
- 组合模式
  - 与 FormLabel、FormDescription、FormMessage 组合实现受控表单；可与 Button、Icon 组合形成带操作的输入框。

```mermaid
classDiagram
class Input {
+type : string
+className : string
}
```

图表来源
- [components/ui/input.tsx:5-6](file://components/ui/input.tsx#L5-L6)

章节来源
- [components/ui/input.tsx:1-26](file://components/ui/input.tsx#L1-L26)

### Dialog 对话框
- 设计规范
  - 覆盖层支持淡入淡出与缩放/滑动动画；内容区固定居中，最大宽度约束；关闭按钮具备可见焦点态与无障碍标签。
- 属性接口
  - Root、Trigger、Portal、Overlay、Content、Header、Footer、Title、Description、Close。
- 样式定制
  - 通过 cn 合并用户类名，可调整阴影、圆角、边距与动画参数。
- 无障碍支持
  - 自动管理焦点陷阱、隐藏背景、提供 sr-only 文本；支持 Escape 键关闭。
- 组合模式
  - 常与 Button（作为 Trigger）组合触发；内容区可嵌套 Form、Card、Text 等组件。

```mermaid
sequenceDiagram
participant U as "用户"
participant B as "Button(触发)"
participant D as "Dialog"
participant O as "Overlay"
participant C as "Content"
U->>B : 点击
B->>D : 打开(更新状态)
D->>O : 渲染覆盖层
D->>C : 渲染内容区
U->>C : Tab 切换焦点
U->>C : Esc 关闭
C->>D : 关闭(更新状态)
D->>O : 移除覆盖层
```

图表来源
- [components/ui/dialog.tsx:9-54](file://components/ui/dialog.tsx#L9-L54)

章节来源
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)

### Form 表单
- 设计规范
  - 基于 react-hook-form 与 Radix Label，提供受控字段上下文、错误状态传播与 aria-* 属性绑定。
- 属性接口
  - Form、FormField、FormItem、FormLabel、FormControl、FormDescription、FormMessage、useFormField。
- 样式定制
  - 错误态自动应用破坏性颜色；描述与消息文本可独立定制。
- 无障碍支持
  - 自动设置 aria-describedby、aria-invalid，确保屏幕阅读器可读取错误信息。
- 组合模式
  - 与 Input、Textarea、Label、Button 组合实现完整表单流程；可与 Dialog 包裹复杂表单。

```mermaid
flowchart TD
Start(["开始"]) --> Provider["FormProvider"]
Provider --> Field["FormField(注册字段)"]
Field --> Item["FormItem(生成ID)"]
Item --> Label["FormLabel(关联ID)"]
Item --> Control["FormControl(注入字段)"]
Control --> Desc["FormDescription(描述)"]
Control --> Msg["FormMessage(错误)"]
Msg --> End(["结束"])
Desc --> End
```

图表来源
- [components/ui/form.tsx:18-179](file://components/ui/form.tsx#L18-L179)

章节来源
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)

### Label、Textarea、Badge、Avatar、Skeleton
- Label：基于 Radix Label 的变体封装，支持禁用态与对齐。
- Textarea：多行输入框，统一尺寸与聚焦态。
- Badge：轻量标签，支持语义变体与描边/填充。
- Avatar：头像容器与图像/回退处理，支持占位与懒加载场景。
- Skeleton：脉冲动画骨架屏，用于内容加载占位。

章节来源
- [components/ui/label.tsx:1-27](file://components/ui/label.tsx#L1-L27)
- [components/ui/textarea.tsx:1-25](file://components/ui/textarea.tsx#L1-L25)
- [components/ui/badge.tsx:1-37](file://components/ui/badge.tsx#L1-L37)
- [components/ui/avatar.tsx:1-51](file://components/ui/avatar.tsx#L1-L51)
- [components/ui/skeleton.tsx:1-16](file://components/ui/skeleton.tsx#L1-L16)

## 依赖关系分析
- 组件依赖
  - 大多数组件依赖 cn 工具函数进行类名合并，确保 Tailwind 变量与用户类名的正确叠加。
  - Dialog 依赖 @radix-ui/react-dialog，Form 依赖 @radix-ui/react-label 与 react-hook-form。
- 工具与配置
  - lib/utils.ts 提供 cn，整合 clsx 与 tailwind-merge，避免冲突类名。
  - tailwind.config.ts 定义主题变量、动画与插件；app/globals.css 注入变量与基础层；components.json 提供组件别名与 Tailwind 配置路径。

```mermaid
graph LR
Utils["lib/utils.ts"] --> All["各组件"]
TWCfg["tailwind.config.ts"] --> Utils
CSS["app/globals.css"] --> TWCfg
CfgJson["components.json"] --> Utils
Radix["@radix-ui/*"] --> Dialog["dialog.tsx"]
RHF["react-hook-form"] --> Form["form.tsx"]
```

图表来源
- [lib/utils.ts:1-7](file://lib/utils.ts#L1-L7)
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [app/globals.css:1-83](file://app/globals.css#L1-L83)
- [components.json:1-21](file://components.json#L1-L21)
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)

章节来源
- [lib/utils.ts:1-7](file://lib/utils.ts#L1-L7)
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [app/globals.css:1-83](file://app/globals.css#L1-L83)
- [components.json:1-21](file://components.json#L1-L21)
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)

## 性能与可访问性
- 性能
  - 组件尽量保持无副作用渲染，避免在渲染阶段进行昂贵计算；使用 asChild 减少多余 DOM 节点。
  - 动画与过渡使用 CSS 实现，避免 JavaScript 动画阻塞主线程。
- 可访问性
  - 所有交互组件遵循 Radix UI 的可访问性约定；表单组件自动设置 aria-* 属性；提供 sr-only 文本与键盘导航。
  - 建议在复杂场景中补充 role、aria-expanded、aria-controls 等属性以增强语义。

[本节为通用指导，不直接分析具体文件]

## 主题系统与样式覆盖
- 主题变量
  - tailwind.config.ts 将颜色、圆角、动画等扩展为 CSS 变量，app/globals.css 在 :root 与 .dark 中定义变量值，实现明/暗主题切换。
- 样式覆盖机制
  - 组件通过 cn 合并类名，用户可在组件上直接传入 className 进行覆盖；优先级由 tailwind-merge 决定，避免冲突。
- Tailwind 集成
  - components.json 指定 UI 组件别名与 Tailwind 配置路径，确保组件库与项目样式一致。

章节来源
- [tailwind.config.ts:1-91](file://tailwind.config.ts#L1-L91)
- [app/globals.css:1-83](file://app/globals.css#L1-L83)
- [components.json:1-21](file://components.json#L1-L21)
- [lib/utils.ts:1-7](file://lib/utils.ts#L1-L7)

## 组合使用与最佳实践
- 组合模式
  - 表单：Form + FormField + FormItem + FormLabel + FormControl(Input/Textarea) + FormDescription + FormMessage + Button。
  - 弹窗：Dialog + DialogTrigger(Button) + DialogOverlay + DialogContent(Card/ScrollArea) + DialogHeader(DialogTitle/DialogDescription) + DialogFooter(Button)。
  - 卡片：Card + CardHeader + CardTitle + CardDescription + CardContent + CardFooter(Badge/Button/Avatar)。
- 最佳实践
  - 使用 asChild 保持语义正确；为表单字段提供明确的 label 与错误提示；为交互元素提供键盘可达性与焦点可见性。
  - 在复杂布局中优先使用 Card 与 ScrollArea；在加载场景使用 Skeleton 提升感知性能。
  - 避免在组件内部硬编码样式，尽量通过 className 与主题变量进行定制。

[本节为通用指导，不直接分析具体文件]

## 故障排查指南
- 类名冲突或样式未生效
  - 检查是否正确引入 app/globals.css；确认 tailwind.config.ts 中的颜色与变量已定义；使用 cn 合并类名时注意顺序。
- 表单错误未显示或不可读
  - 确认 FormField 上下文是否正确包裹；检查 useFormField 返回的 id 与 aria-* 属性是否绑定；确保 FormMessage 存在错误时才渲染。
- 对话框无法聚焦或关闭异常
  - 确认 DialogTrigger 与 DialogRoot 的状态同步；检查 Overlay 与 Content 的动画类名；确保关闭按钮存在且可获得焦点。
- 头像回退与图片加载问题
  - 确保 AvatarImage 的 src 正确；在图片加载失败时 AvatarFallback 会显示；可结合 Skeleton 优化加载体验。

章节来源
- [components/ui/form.tsx:44-65](file://components/ui/form.tsx#L44-L65)
- [components/ui/dialog.tsx:32-54](file://components/ui/dialog.tsx#L32-L54)
- [components/ui/avatar.tsx:23-48](file://components/ui/avatar.tsx#L23-L48)
- [lib/utils.ts:1-7](file://lib/utils.ts#L1-L7)

## 结论
PEAK-MAP 的 UI 组件库以 Radix UI 为基础，结合 Tailwind CSS 变量与 class-variance-authority 的变体系统，提供了高可组合性、强可访问性与良好主题适配的组件体系。通过 Form、Dialog、Card 等组件的协同，能够快速搭建复杂页面与交互流程。建议在实际开发中遵循本文档的组合模式与最佳实践，确保一致性与可维护性。