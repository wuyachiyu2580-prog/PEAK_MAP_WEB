# UI基础组件库

<cite>
**本文引用的文件**
- [components/ui/button.tsx](file://components/ui/button.tsx)
- [components/ui/input.tsx](file://components/ui/input.tsx)
- [components/ui/card.tsx](file://components/ui/card.tsx)
- [components/ui/dialog.tsx](file://components/ui/dialog.tsx)
- [components/ui/form.tsx](file://components/ui/form.tsx)
- [components/ui/select.tsx](file://components/ui/select.tsx)
- [components/ui/table.tsx](file://components/ui/table.tsx)
- [components/ui/label.tsx](file://components/ui/label.tsx)
- [components/ui/checkbox.tsx](file://components/ui/checkbox.tsx)
- [components/ui/radio-group.tsx](file://components/ui/radio-group.tsx)
- [components/ui/textarea.tsx](file://components/ui/textarea.tsx)
- [components/ui/avatar.tsx](file://components/ui/avatar.tsx)
- [components/ui/badge.tsx](file://components/ui/badge.tsx)
- [components/ui/alert.tsx](file://components/ui/alert.tsx)
- [components/ui/skeleton.tsx](file://components/ui/skeleton.tsx)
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
本文件为 PEAK-MAP 项目的 UI 基础组件库文档，聚焦于基于 Radix UI 的一组可组合、可访问、可定制的基础组件。内容涵盖 Button 按钮、Input 输入框、Card 卡片、Dialog 对话框、Form 表单、Select 选择器、Table 表格等核心组件，系统阐述其属性配置、事件处理、样式定制与可访问性支持（键盘导航、屏幕阅读器兼容、ARIA 属性），并提供使用示例与最佳实践，帮助开发者在项目中高效、一致地构建用户界面。

## 项目结构
UI 组件集中位于 components/ui 目录下，采用“按功能模块拆分”的组织方式：每个组件独立文件，遵循统一的命名与导出规范；组件内部通过 cn 工具函数合并 Tailwind 类名，并广泛使用 Radix UI 提供的语义化原语以确保可访问性与行为一致性。

```mermaid
graph TB
subgraph "UI 组件目录"
BTN["button.tsx"]
INP["input.tsx"]
CARD["card.tsx"]
DLG["dialog.tsx"]
FORM["form.tsx"]
SEL["select.tsx"]
TAB["table.tsx"]
LAB["label.tsx"]
CHK["checkbox.tsx"]
RG["radio-group.tsx"]
TXT["textarea.tsx"]
AVA["avatar.tsx"]
BAD["badge.tsx"]
ALR["alert.tsx"]
SK["skeleton.tsx"]
end
BTN --> |"使用"| CN["lib/utils.ts<br/>cn(...)"]
INP --> CN
CARD --> CN
DLG --> CN
FORM --> CN
SEL --> CN
TAB --> CN
LAB --> CN
CHK --> CN
RG --> CN
TXT --> CN
AVA --> CN
BAD --> CN
ALR --> CN
SK --> CN
```

图表来源
- [components/ui/button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [components/ui/input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [components/ui/card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)
- [components/ui/select.tsx:1-161](file://components/ui/select.tsx#L1-L161)
- [components/ui/table.tsx:1-118](file://components/ui/table.tsx#L1-L118)
- [components/ui/label.tsx:1-27](file://components/ui/label.tsx#L1-L27)
- [components/ui/checkbox.tsx:1-31](file://components/ui/checkbox.tsx#L1-L31)
- [components/ui/radio-group.tsx:1-45](file://components/ui/radio-group.tsx#L1-L45)
- [components/ui/textarea.tsx:1-25](file://components/ui/textarea.tsx#L1-L25)
- [components/ui/avatar.tsx:1-51](file://components/ui/avatar.tsx#L1-L51)
- [components/ui/badge.tsx:1-37](file://components/ui/badge.tsx#L1-L37)
- [components/ui/alert.tsx:1-60](file://components/ui/alert.tsx#L1-L60)
- [components/ui/skeleton.tsx:1-16](file://components/ui/skeleton.tsx#L1-L16)

章节来源
- [components/ui/button.tsx:1-57](file://components/ui/button.tsx#L1-L57)
- [components/ui/input.tsx:1-26](file://components/ui/input.tsx#L1-L26)
- [components/ui/card.tsx:1-87](file://components/ui/card.tsx#L1-L87)
- [components/ui/dialog.tsx:1-123](file://components/ui/dialog.tsx#L1-L123)
- [components/ui/form.tsx:1-180](file://components/ui/form.tsx#L1-L180)
- [components/ui/select.tsx:1-161](file://components/ui/select.tsx#L1-L161)
- [components/ui/table.tsx:1-118](file://components/ui/table.tsx#L1-L118)
- [components/ui/label.tsx:1-27](file://components/ui/label.tsx#L1-L27)
- [components/ui/checkbox.tsx:1-31](file://components/ui/checkbox.tsx#L1-L31)
- [components/ui/radio-group.tsx:1-45](file://components/ui/radio-group.tsx#L1-L45)
- [components/ui/textarea.tsx:1-25](file://components/ui/textarea.tsx#L1-L25)
- [components/ui/avatar.tsx:1-51](file://components/ui/avatar.tsx#L1-L51)
- [components/ui/badge.tsx:1-37](file://components/ui/badge.tsx#L1-L37)
- [components/ui/alert.tsx:1-60](file://components/ui/alert.tsx#L1-L60)
- [components/ui/skeleton.tsx:1-16](file://components/ui/skeleton.tsx#L1-L16)

## 核心组件
本节对关键组件进行概览式说明，包含属性、事件与样式要点，便于快速查阅与集成。

- Button 按钮
  - 支持变体与尺寸两类变体，通过类名变体工具生成；支持透传原生按钮属性；支持 asChild 使用 Slot 包裹任意元素。
  - 可访问性：继承原生按钮语义，自动具备键盘激活与焦点环。
  - 样式定制：通过 className 合并 Tailwind 类；可切换 variant/size 或自定义类名覆盖默认样式。
  - 参考路径：[components/ui/button.tsx:36-56](file://components/ui/button.tsx#L36-L56)

- Input 输入框
  - 透传原生 input 属性，内置聚焦态与禁用态样式；支持类型与类名扩展。
  - 可访问性：原生语义，配合 Label 使用时具备关联性。
  - 样式定制：通过 className 扩展边框、背景、内边距等。
  - 参考路径：[components/ui/input.tsx:5-25](file://components/ui/input.tsx#L5-L25)

- Card 卡片
  - 提供 Card、CardHeader、CardTitle、CardDescription、CardContent、CardFooter 多子组件，便于结构化布局。
  - 样式定制：通过 className 覆盖容器与标题、描述、内容区的默认样式。
  - 参考路径：[components/ui/card.tsx:5-86](file://components/ui/card.tsx#L5-L86)

- Dialog 对话框
  - 基于 Radix UI 对话框原语，提供 Root、Trigger、Portal、Overlay、Content、Header、Footer、Title、Description 等子组件。
  - 可访问性：自动管理焦点陷阱、遮罩层、键盘关闭（Esc）、屏幕阅读器标签与描述。
  - 样式定制：通过 className 自定义动画、定位、尺寸与外观。
  - 参考路径：[components/ui/dialog.tsx:9-122](file://components/ui/dialog.tsx#L9-L122)

- Form 表单
  - 基于 react-hook-form 与 Radix UI Label，提供 Form、FormField、FormItem、FormLabel、FormControl、FormDescription、FormMessage 等上下文化组件。
  - 可访问性：自动注入 aria-invalid、aria-describedby、htmlFor 等属性，提升屏幕阅读器体验。
  - 样式定制：通过 className 控制间距与错误态样式；错误信息动态渲染。
  - 参考路径：[components/ui/form.tsx:18-179](file://components/ui/form.tsx#L18-L179)

- Select 选择器
  - 基于 Radix UI Select，提供 Root、Group、Value、Trigger、Content、Label、Item、Separator、ScrollUp/DownButton 等子组件。
  - 可访问性：支持键盘导航、滚动按钮、弹出层定位与无障碍标签。
  - 样式定制：通过 className 定制触发器、内容区、项与指示器样式。
  - 参考路径：[components/ui/select.tsx:9-160](file://components/ui/select.tsx#L9-L160)

- Table 表格
  - 提供 Table、TableHeader、TableBody、TableFooter、TableHead、TableRow、TableCell、TableCaption 八个子组件，统一表格结构与样式。
  - 样式定制：通过 className 覆盖边框、悬停、选中态与字体大小。
  - 参考路径：[components/ui/table.tsx:5-117](file://components/ui/table.tsx#L5-L117)

- Label、Checkbox、RadioGroup、Textarea、Avatar、Badge、Alert、Skeleton
  - Label：基于 Radix UI Label，提供类名变体与禁用态样式。
  - Checkbox/RadioGroup：基于 Radix UI 原语，提供指示器与焦点环样式。
  - Textarea：原生 textarea 的样式封装与类名合并。
  - Avatar：头像容器、图片与占位文本的三段式结构。
  - Badge：徽标类名变体与边框样式。
  - Alert：警示容器与标题、描述子组件，支持破坏性样式。
  - Skeleton：脉冲加载骨架屏。
  - 参考路径：
    - [components/ui/label.tsx:9-26](file://components/ui/label.tsx#L9-L26)
    - [components/ui/checkbox.tsx:9-30](file://components/ui/checkbox.tsx#L9-L30)
    - [components/ui/radio-group.tsx:9-44](file://components/ui/radio-group.tsx#L9-L44)
    - [components/ui/textarea.tsx:5-24](file://components/ui/textarea.tsx#L5-L24)
    - [components/ui/avatar.tsx:8-50](file://components/ui/avatar.tsx#L8-L50)
    - [components/ui/badge.tsx:6-36](file://components/ui/badge.tsx#L6-L36)
    - [components/ui/alert.tsx:6-59](file://components/ui/alert.tsx#L6-L59)
    - [components/ui/skeleton.tsx:3-15](file://components/ui/skeleton.tsx#L3-L15)

章节来源
- [components/ui/button.tsx:36-56](file://components/ui/button.tsx#L36-L56)
- [components/ui/input.tsx:5-25](file://components/ui/input.tsx#L5-L25)
- [components/ui/card.tsx:5-86](file://components/ui/card.tsx#L5-L86)
- [components/ui/dialog.tsx:9-122](file://components/ui/dialog.tsx#L9-L122)
- [components/ui/form.tsx:18-179](file://components/ui/form.tsx#L18-L179)
- [components/ui/select.tsx:9-160](file://components/ui/select.tsx#L9-L160)
- [components/ui/table.tsx:5-117](file://components/ui/table.tsx#L5-L117)
- [components/ui/label.tsx:9-26](file://components/ui/label.tsx#L9-L26)
- [components/ui/checkbox.tsx:9-30](file://components/ui/checkbox.tsx#L9-L30)
- [components/ui/radio-group.tsx:9-44](file://components/ui/radio-group.tsx#L9-L44)
- [components/ui/textarea.tsx:5-24](file://components/ui/textarea.tsx#L5-L24)
- [components/ui/avatar.tsx:8-50](file://components/ui/avatar.tsx#L8-L50)
- [components/ui/badge.tsx:6-36](file://components/ui/badge.tsx#L6-L36)
- [components/ui/alert.tsx:6-59](file://components/ui/alert.tsx#L6-L59)
- [components/ui/skeleton.tsx:3-15](file://components/ui/skeleton.tsx#L3-L15)

## 架构总览
组件库整体采用“原语 + 变体 + 上下文”的设计模式：
- 原语层：基于 Radix UI 的语义化原语，保证可访问性与行为一致性。
- 变体层：使用类名变体工具生成不同风格的类名组合，支持主题色板与尺寸体系。
- 上下文层：表单组件通过上下文共享字段 ID、描述与消息 ID，自动注入 ARIA 属性。
- 工具层：统一的 cn 工具负责类名合并，避免冲突并支持覆盖。

```mermaid
graph TB
R["Radix UI 原语"]
V["类名变体工具<br/>cva(...)"]
C["组件实现"]
U["工具函数<br/>cn(...)"]
F["表单上下文<br/>react-hook-form"]
R --> C
V --> C
U --> C
F --> C
C --> |"导出"| E["应用层使用"]
```

图表来源
- [components/ui/button.tsx:7-34](file://components/ui/button.tsx#L7-L34)
- [components/ui/form.tsx:27-65](file://components/ui/form.tsx#L27-L65)
- [components/ui/select.tsx:15-32](file://components/ui/select.tsx#L15-L32)
- [components/ui/dialog.tsx:17-54](file://components/ui/dialog.tsx#L17-L54)
- [components/ui/table.tsx:5-16](file://components/ui/table.tsx#L5-L16)

## 详细组件分析

### Button 按钮
- 设计要点
  - 通过变体与尺寸生成多风格按钮，支持 asChild 将按钮语义包裹到任意元素。
  - 内置聚焦环、禁用态与过渡动画，适配键盘与鼠标交互。
- 关键属性
  - variant: default | destructive | outline | secondary | ghost | link
  - size: default | sm | lg | icon
  - asChild: 是否以 Slot 包裹子元素
  - 其他原生 button 属性透传
- 事件处理
  - onClick 等原生事件透传；可结合表单或路由逻辑使用。
- 样式定制
  - 通过 className 合并 Tailwind 类；可覆盖默认颜色、圆角、内边距与尺寸。
- 可访问性
  - 原生按钮语义，自动支持 Enter/Space 键激活与焦点环。
- 示例参考
  - [components/ui/button.tsx:36-56](file://components/ui/button.tsx#L36-L56)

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
}
Button --> Variants : "使用变体"
```

图表来源
- [components/ui/button.tsx:7-34](file://components/ui/button.tsx#L7-L34)

章节来源
- [components/ui/button.tsx:36-56](file://components/ui/button.tsx#L36-L56)

### Input 输入框
- 设计要点
  - 统一边框、背景、占位符与聚焦态样式；支持禁用态与类型控制。
- 关键属性
  - type: text/password/email 等
  - className: 扩展样式
  - 其他原生 input 属性透传
- 事件处理
  - onChange/onBlur/onFocus 等原生事件透传；建议配合表单库进行校验。
- 样式定制
  - 通过 className 覆盖边框、圆角、内边距与禁用态。
- 可访问性
  - 配合 Label 使用时具备关联性；聚焦态具备可见焦点环。
- 示例参考
  - [components/ui/input.tsx:5-25](file://components/ui/input.tsx#L5-L25)

章节来源
- [components/ui/input.tsx:5-25](file://components/ui/input.tsx#L5-L25)

### Card 卡片
- 设计要点
  - 结构化子组件：Header/Title/Description/Content/Footer，便于灵活布局。
- 关键属性
  - className: 覆盖容器与各子区域样式
- 事件处理
  - 透传 div 原生属性；适合承载表单、列表或详情内容。
- 样式定制
  - 通过 className 覆盖边框、阴影、内边距与标题字体大小。
- 可访问性
  - 无特殊交互，遵循容器语义即可。
- 示例参考
  - [components/ui/card.tsx:5-86](file://components/ui/card.tsx#L5-L86)

```mermaid
classDiagram
class Card {
+className : string
}
class CardHeader {
+className : string
}
class CardTitle {
+className : string
}
class CardDescription {
+className : string
}
class CardContent {
+className : string
}
class CardFooter {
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
- [components/ui/card.tsx:5-86](file://components/ui/card.tsx#L5-L86)

### Dialog 对话框
- 设计要点
  - Portal 渲染 Overlay 与 Content，自动管理打开/关闭动画与焦点陷阱。
- 关键属性
  - Trigger/Portal/Overlay/Content/Close/Title/Description/Footer/Header
  - className: 覆盖动画、定位、尺寸与外观
- 事件处理
  - Close 触发器用于关闭；支持 Esc 键关闭。
- 样式定制
  - 通过 className 覆盖居中、缩放、滑入/滑出动画与尺寸。
- 可访问性
  - 自动设置 role、aria-labelledby、aria-describedby；关闭按钮包含 sr-only 文本。
- 示例参考
  - [components/ui/dialog.tsx:9-122](file://components/ui/dialog.tsx#L9-L122)

```mermaid
sequenceDiagram
participant U as "用户"
participant T as "DialogTrigger"
participant P as "Portal"
participant O as "Overlay"
participant C as "Content"
participant X as "Close"
U->>T : 点击/键盘激活
T-->>P : 打开
P-->>O : 渲染遮罩
P-->>C : 渲染内容
U->>X : 点击关闭
X-->>P : 关闭
P-->>O : 隐藏
P-->>C : 隐藏
```

图表来源
- [components/ui/dialog.tsx:9-54](file://components/ui/dialog.tsx#L9-L54)

章节来源
- [components/ui/dialog.tsx:9-122](file://components/ui/dialog.tsx#L9-L122)

### Form 表单
- 设计要点
  - FormProvider 提供上下文；FormField 注入字段名；FormItem 生成唯一 ID；useFormField 汇总字段状态与 ARIA 属性。
- 关键属性
  - Form/FormLabel/FormControl/FormDescription/FormMessage/FormField/FormItem
  - className: 控制间距与错误态样式
- 事件处理
  - 与 react-hook-form 集成，支持实时校验与错误提示。
- 样式定制
  - 错误态通过 className 与条件样式控制；描述与消息 ID 动态注入。
- 可访问性
  - 自动注入 aria-invalid、aria-describedby；Label 与控件建立关联。
- 示例参考
  - [components/ui/form.tsx:18-179](file://components/ui/form.tsx#L18-L179)

```mermaid
flowchart TD
Start(["开始"]) --> Provider["FormProvider 提供上下文"]
Provider --> Field["FormField 注入字段名"]
Field --> Item["FormItem 生成唯一 ID"]
Item --> Label["FormLabel 绑定 htmlFor"]
Item --> Control["FormControl 注入 ARIA 属性"]
Control --> Desc["FormDescription 注入 ID"]
Control --> Msg["FormMessage 渲染错误"]
Msg --> End(["结束"])
```

图表来源
- [components/ui/form.tsx:27-167](file://components/ui/form.tsx#L27-L167)

章节来源
- [components/ui/form.tsx:18-179](file://components/ui/form.tsx#L18-L179)

### Select 选择器
- 设计要点
  - Trigger 触发弹出层；Content 弹出内容；Viewport 展示项；Item 支持选中指示器；ScrollUp/DownButton 支持滚动。
- 关键属性
  - Trigger/Content/Item/Label/ScrollUpButton/ScrollDownButton
  - className: 覆盖触发器、内容区、项与指示器样式
- 事件处理
  - 选择项后自动更新值；支持键盘导航与滚动。
- 样式定制
  - 通过 className 覆盖尺寸、定位与动画。
- 可访问性
  - 支持键盘导航、滚动按钮、无障碍标签与指示器。
- 示例参考
  - [components/ui/select.tsx:9-160](file://components/ui/select.tsx#L9-L160)

```mermaid
classDiagram
class SelectRoot {
+className : string
}
class SelectTrigger {
+className : string
}
class SelectContent {
+className : string
+position : "popper"
}
class SelectItem {
+className : string
}
SelectRoot --> SelectTrigger
SelectRoot --> SelectContent
SelectContent --> SelectItem
```

图表来源
- [components/ui/select.tsx:9-100](file://components/ui/select.tsx#L9-L100)

章节来源
- [components/ui/select.tsx:9-160](file://components/ui/select.tsx#L9-L160)

### Table 表格
- 设计要点
  - Table 包裹容器，自动添加横向滚动；各子组件统一边框、悬停与选中态。
- 关键属性
  - Table/TableHeader/TableBody/TableFooter/TableHead/TableRow/TableCell/TableCaption
  - className: 覆盖表格宽度、字号、边框与选中态
- 事件处理
  - 透传 tr/td/th 原生属性；可结合状态管理实现行级操作。
- 样式定制
  - 通过 className 覆盖行高、内边距与选中背景。
- 可访问性
  - 保持原生表格语义，利于屏幕阅读器解析。
- 示例参考
  - [components/ui/table.tsx:5-117](file://components/ui/table.tsx#L5-L117)

```mermaid
classDiagram
class Table {
+className : string
}
class TableHeader {
+className : string
}
class TableBody {
+className : string
}
class TableFooter {
+className : string
}
class TableRow {
+className : string
}
class TableHead {
+className : string
}
class TableCell {
+className : string
}
Table --> TableHeader
Table --> TableBody
Table --> TableFooter
TableBody --> TableRow
TableHeader --> TableHead
TableBody --> TableCell
```

图表来源
- [components/ui/table.tsx:5-117](file://components/ui/table.tsx#L5-L117)

章节来源
- [components/ui/table.tsx:5-117](file://components/ui/table.tsx#L5-L117)

### 其他常用组件
- Label、Checkbox、RadioGroup、Textarea、Avatar、Badge、Alert、Skeleton
  - 均采用 Radix UI 原语或简单样式封装，提供一致的类名合并与可访问性支持。
  - 参考路径：
    - [components/ui/label.tsx:9-26](file://components/ui/label.tsx#L9-L26)
    - [components/ui/checkbox.tsx:9-30](file://components/ui/checkbox.tsx#L9-L30)
    - [components/ui/radio-group.tsx:9-44](file://components/ui/radio-group.tsx#L9-L44)
    - [components/ui/textarea.tsx:5-24](file://components/ui/textarea.tsx#L5-L24)
    - [components/ui/avatar.tsx:8-50](file://components/ui/avatar.tsx#L8-L50)
    - [components/ui/badge.tsx:6-36](file://components/ui/badge.tsx#L6-L36)
    - [components/ui/alert.tsx:6-59](file://components/ui/alert.tsx#L6-L59)
    - [components/ui/skeleton.tsx:3-15](file://components/ui/skeleton.tsx#L3-L15)

章节来源
- [components/ui/label.tsx:9-26](file://components/ui/label.tsx#L9-L26)
- [components/ui/checkbox.tsx:9-30](file://components/ui/checkbox.tsx#L9-L30)
- [components/ui/radio-group.tsx:9-44](file://components/ui/radio-group.tsx#L9-L44)
- [components/ui/textarea.tsx:5-24](file://components/ui/textarea.tsx#L5-L24)
- [components/ui/avatar.tsx:8-50](file://components/ui/avatar.tsx#L8-L50)
- [components/ui/badge.tsx:6-36](file://components/ui/badge.tsx#L6-L36)
- [components/ui/alert.tsx:6-59](file://components/ui/alert.tsx#L6-L59)
- [components/ui/skeleton.tsx:3-15](file://components/ui/skeleton.tsx#L3-L15)

## 依赖关系分析
- 组件间耦合
  - 组件之间低耦合：通过 cn 工具与 Radix UI 原语解耦，便于独立维护与替换。
  - 表单组件强依赖 react-hook-form 与 @radix-ui/react-label，形成上下文依赖链。
- 外部依赖
  - Radix UI：提供可访问性与行为一致性的原语。
  - class-variance-authority：提供变体类名生成。
  - lucide-react：提供图标组件。
  - react-hook-form：提供表单上下文与字段状态。
- 潜在循环依赖
  - 当前结构未发现循环依赖；如需扩展，请避免组件互相直接导入。

```mermaid
graph LR
BTN["Button"] --> CN["cn(...)"]
INP["Input"] --> CN
CARD["Card"] --> CN
DLG["Dialog"] --> CN
FORM["Form"] --> CN
SEL["Select"] --> CN
TAB["Table"] --> CN
LAB["Label"] --> CN
CHK["Checkbox"] --> CN
RG["RadioGroup"] --> CN
TXT["Textarea"] --> CN
AVA["Avatar"] --> CN
BAD["Badge"] --> CN
ALR["Alert"] --> CN
SK["Skeleton"] --> CN
FORM --> RHF["react-hook-form"]
FORM --> RLabel["@radix-ui/react-label"]
DLG --> RDialog["@radix-ui/react-dialog"]
SEL --> RSelect["@radix-ui/react-select"]
BTN --> CVA["class-variance-authority"]
LAB --> CVA
BAD --> CVA
DLG --> LIcon["lucide-react"]
SEL --> LIcon
CHK --> LIcon
RG --> LIcon
```

图表来源
- [components/ui/button.tsx:1-6](file://components/ui/button.tsx#L1-L6)
- [components/ui/form.tsx:1-16](file://components/ui/form.tsx#L1-L16)
- [components/ui/dialog.tsx:1-7](file://components/ui/dialog.tsx#L1-L7)
- [components/ui/select.tsx:1-7](file://components/ui/select.tsx#L1-L7)
- [components/ui/checkbox.tsx:1-5](file://components/ui/checkbox.tsx#L1-L5)
- [components/ui/radio-group.tsx:1-5](file://components/ui/radio-group.tsx#L1-L5)
- [components/ui/label.tsx:1-7](file://components/ui/label.tsx#L1-L7)
- [components/ui/badge.tsx:1-4](file://components/ui/badge.tsx#L1-L4)

章节来源
- [components/ui/button.tsx:1-6](file://components/ui/button.tsx#L1-L6)
- [components/ui/form.tsx:1-16](file://components/ui/form.tsx#L1-L16)
- [components/ui/dialog.tsx:1-7](file://components/ui/dialog.tsx#L1-L7)
- [components/ui/select.tsx:1-7](file://components/ui/select.tsx#L1-L7)
- [components/ui/checkbox.tsx:1-5](file://components/ui/checkbox.tsx#L1-L5)
- [components/ui/radio-group.tsx:1-5](file://components/ui/radio-group.tsx#L1-L5)
- [components/ui/label.tsx:1-7](file://components/ui/label.tsx#L1-L7)
- [components/ui/badge.tsx:1-4](file://components/ui/badge.tsx#L1-L4)

## 性能考量
- 渲染优化
  - 使用 forwardRef 与透传属性减少不必要的包装层级；仅在必要时使用 asChild。
  - 通过 className 合并而非内联样式，降低重排与重绘成本。
- 可访问性与交互
  - 优先使用原生语义元素与 Radix UI 原语，避免自定义复杂交互导致的性能损耗。
- 主题与样式
  - 利用变体工具与 Tailwind 类名组合，避免运行时计算样式带来的性能问题。
- 表单场景
  - 在高频输入场景中，合理拆分表单域与延迟校验，避免过度 re-render。

## 故障排查指南
- 表单错误未显示
  - 检查是否在 FormField 中正确注入字段名；确认 useFormField 返回的 formMessageId 是否存在。
  - 参考路径：[components/ui/form.tsx:44-65](file://components/ui/form.tsx#L44-L65)
- ARIA 属性缺失
  - 确认 FormControl 是否包裹了实际控件；检查 aria-invalid 与 aria-describedby 是否被注入。
  - 参考路径：[components/ui/form.tsx:106-126](file://components/ui/form.tsx#L106-L126)
- 对话框无法关闭或焦点异常
  - 检查 DialogTrigger 与 DialogClose 的使用；确认 Portal 正确挂载且 Overlay/Content 样式未被覆盖导致不可见。
  - 参考路径：[components/ui/dialog.tsx:9-54](file://components/ui/dialog.tsx#L9-L54)
- 选择器滚动条不生效
  - 确认 SelectContent 的 position 与 Viewport 高度计算；检查 ScrollUp/DownButton 是否正确渲染。
  - 参考路径：[components/ui/select.tsx:70-100](file://components/ui/select.tsx#L70-L100)
- 输入框样式错乱
  - 检查 className 合并顺序；确保禁用态与聚焦态类名未被意外覆盖。
  - 参考路径：[components/ui/input.tsx:10-21](file://components/ui/input.tsx#L10-L21)

章节来源
- [components/ui/form.tsx:44-65](file://components/ui/form.tsx#L44-L65)
- [components/ui/form.tsx:106-126](file://components/ui/form.tsx#L106-L126)
- [components/ui/dialog.tsx:9-54](file://components/ui/dialog.tsx#L9-L54)
- [components/ui/select.tsx:70-100](file://components/ui/select.tsx#L70-L100)
- [components/ui/input.tsx:10-21](file://components/ui/input.tsx#L10-L21)

## 结论
PEAK-MAP 的 UI 基础组件库以 Radix UI 为核心，结合类名变体与上下文机制，提供了高可访问性、可定制与易维护的组件体系。通过统一的工具函数与清晰的子组件划分，开发者可以快速搭建一致的用户界面，并在表单、对话框、选择器与表格等常见场景中获得良好的开发体验与用户体验。

## 附录
- 最佳实践
  - 优先使用语义化原语与上下文组件，减少自定义复杂交互。
  - 在表单中统一使用 Form 组件族，确保 ARIA 属性与错误提示一致。
  - 使用 asChild 时注意可访问性与视觉一致性。
  - 通过 className 合并实现样式覆盖，避免内联样式的性能与维护问题。
- 主题与样式覆盖
  - 利用变体工具与 Tailwind 类名组合，按需覆盖默认样式；保持主题变量的一致性。
  - 对于需要全局覆盖的样式，建议在全局样式中统一定义，避免在组件内重复覆盖。