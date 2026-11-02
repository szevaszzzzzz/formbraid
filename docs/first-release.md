# FormBraid 首版设计

首版目标：快速设计一张表单，并在 React 中完成填报、校验和取值。本文定义实现约定；当前工程状态见 [README](../README.md)，开发任务见 [TODO](../TODO.md)。

## 0. 项目方向与取舍

整个项目以“简洁而不简单的表单设计器与渲染器、极致轻量化、让使用方没有负担”为方向。轻量同时约束运行体积、安装依赖、接入配置、界面认知和维护成本；以下是实现与验收要求；首版实际成本已随综合验收记录在 README，最终体积预算仍由发布准备阶段确认。

- 默认可用：基础接入只需组件、Schema 和库 CSS，已有 React 环境可直接使用；常用行为提供合理默认值，字段注册、主题定制和联动按需配置。组件和依赖的组装由库承担。
- 界面简洁：设计、预览、填写的主要操作直接可见，属性随选中节点显示，低频配置渐进展开；每个新增配置项都应对应明确的使用场景。
- 基础完整：值、默认值、校验、回填、重置、子表单、只读与错误定位遵守一致契约，键盘操作和无障碍随功能实现，降低宿主补偿行为差异的成本。
- 成本随使用增长：渲染、设计和旧格式导入保持独立；普通填报只承担自身需要的运行成本，日期等能力的增量单独测量。宿主复用 React，直接消费库 CSS，样式限定在组件范围。
- 扩展保持克制：优先完成常见表单闭环，通过实例级叶子字段承接专用控件；业务请求、保存和提交由宿主组合，新增抽象与运行依赖须有当前需求和成本依据。

功能、API 或依赖变更同时检查使用收益与成本。先验证现有能力能否满足需求，再决定扩展；同等可靠性下优先选择默认流程更短、依赖更少、维护更直接的实现。轻量化随功能阶段验收，记录固定示例的压缩 JS / CSS、依赖和接入步骤；未测量前不承诺体积数字。

## 1. 首版范围

| 能力 | 范围 |
|---|---|
| 字段 | 单行、多行、数字、单选、多选、下拉、开关、日期 |
| 布局 | 单列、栅格、分组、静态文本、分隔线 |
| 子表单 | 单层对象数组；新增、删除、重排、默认行、最大行数；PC 表格、H5 卡片 |
| 设计器 | PC 添加、拖拽排序、属性编辑、复制删除、撤销重做、预览、JSON 存取 |
| 渲染器 | PC/H5 自适应、填写、只读、初始值、回填、重置 |
| 校验与联动 | 必填、长度、数值范围、常用格式；根字段触发显隐、必填、只读 |
| 字段扩展 | 按实例追加叶子字段，复用渲染、取值、校验与基础属性编辑 |
| VForm3 导入（暂缓） | 保留转换边界约定，不实施、不纳入当前首版验收或发布前置条件 |
| 示例 | 一张可编辑表单，串联设计、预览、原生 JSON 保存恢复和填写；旧格式导入暂缓 |

日期只支持日期选择；子表单不支持嵌套、旧行特殊权限和默认行保护。人员、文件、图片、签名、级联、评分、富文本、标签页、合并表格、时间范围、公式、SQL、远程计算、异步业务校验、复杂权限、通用脚本与 H5 设计器均延后。

保存、提交和业务请求由宿主负责，基本使用不要求后端、权限系统或插件平台。

## 2. 界面和使用流程

默认流程：添加字段 → 调整属性 → 预览 → 导出 Schema → 在业务页面渲染。

首版设计器采用字段、画布、属性三栏。左侧以两列带图标的按钮同时展示布局、表单、展示和已注册的扩展组件分区，支持拖到画布或点击添加；画布右上方提供复制、删除、撤销、重做、原生 JSON 保存恢复和预览；业务持久化与发布由宿主提供。属性面板区分组件与表单：组件优先显示业务路径、标签、默认值、必填和占位提示，其余支持项折叠；全表统一配置标签和控件尺寸。当前已实现添加、选中、属性编辑及同作用域拖拽排序，新字段自动生成唯一 ID、业务键及可用默认配置；工具栏提供原生 JSON 保存恢复和完整 Schema 的独立预览填写。

设计器填满宿主分配的确定高度，flex / grid 承载区域需允许 `min-height: 0`；库不设置宿主视口高度，也不修改全局页面滚动。画布操作区、面板标题及属性页签固定，组件目录、画布和属性正文分别内部滚动，滚到边缘不向宿主串联滚动。组件目录与属性正文保留上下 `.5rem` 安全留白，画布工作区与内部表单分别提供上下 `1rem` 安全留白并计入滚动范围，确保首尾组件轮廓、浮动操作条与属性焦点环完整显示；画布内部表单底部留白为 `2rem`，供末尾节点框外操作条使用。三栏宽度为 `15rem / 剩余空间 / 20rem`；设计器自身容器低于 `64rem` 时显示“组件 / 画布 / 属性”工作区切换，默认画布，不再纵向堆叠。面板保持挂载，切换保留草稿与滚动位置，隐藏区域不可聚焦；窄容器使用点击添加后切回画布的流程。编辑历史和选中组件操作采用带名称提示的图标按钮，JSON 和预览保留文字，全部集中在画布标题右侧，窄时按操作组换行；下一行使用“表单 → 祖先 → 当前节点”的可点击路径和独立节点数量；点击祖先或根级只切换选中状态，当前项通过 `aria-current` 标记，长名称省略并保留完整标题，长路径横向滚动并使当前项可见。窄容器切换至组件或属性工作区时，画布操作区一起隐藏，焦点恢复回退到当前可见的工作区按钮。demo 自行使用 `100dvh` 分配剩余空间。

中央滚动工作区使用现有 muted token，表单内容使用 background token，最大宽度为 `70rem`（1120px），居中并按可用空间收缩，不增加装饰性卡片或阴影。限宽只影响设计画布；桌面与移动端判断仍由设计器整体容器的 `64rem` 断点决定，不修改 Schema 栅格或 renderer / 预览行为。工具栏按编辑历史、选中组件操作、JSON 与预览分组，操作组整体换行，预览沿用默认按钮样式。

全表属性分为“标签布局”和“字段外观”。标签宽度仅在有效标签位置为左侧时显示，组件有效位置依次取组件配置、表单配置、默认左侧；不随临时画布终端变化隐藏桌面配置。切换标签位置不清除已有宽度。宽度输入旁显示 px 单位，空值提示默认 100px 或继承的全表宽度；完整合法的输入即时生效，不再显示应用按钮，未完成输入保留草稿并在失焦时提示错误。

PC/H5 共用 Schema 与值模型，默认按容器宽度 `768px` 切换，宿主可指定终端；移动端使用单列和卡片子表单，只读展示文本及列表。使用中性色、单一强调色和统一错误样式，空白表单、未知组件、导入及校验失败应有明确提示。

库独立输出 CSS，宿主无需配置 Tailwind。类名与主题变量使用 `formbraid` 命名空间，基础样式限定在根节点，弹层共享主题容器，不注入全局 Preflight。

## 3. 技术与模块

### 技术栈图

下图按职责展示技术选型。工程工具、core 值校验、基础字段渲染、自适应布局、单层子表单与根字段联动已接通；渲染器和设计器通用 UI 已按需适配 shadcn/ui 的 Base UI 组件源码，日期按需加载。设计器已接通受控结构、属性编辑、拖拽、复制删除和历史。

```mermaid
flowchart TB
    Tools["工程基础（已接通）<br/>Bun workspaces：依赖安装与脚本<br/>Node.js：工具运行时"]
    Build["开发与编译（已接通）<br/>Vite：开发服务 / JavaScript 与 CSS<br/>TypeScript CLI：类型检查 / 声明生成"]
    UI["界面基础（已接通）<br/>React / React DOM / Base UI<br/>shadcn/ui：按需适配组件源码<br/>独立 CSS / CSS Variables"]
    Fill["基础填报与校验（已实现）<br/>React Hook Form 保存当前值<br/>core / Valibot 执行校验"]
    Editing["设计编辑与历史（已实现）<br/>宿主持有 Schema；Zustand 保存实例状态与历史快照<br/>dnd kit core + sortable：指针 / 键盘拖拽与布局过渡"]
    Dates["日期字段（已实现）<br/>DayPicker / date-fns<br/>按需加载"]
    Tools --> Build
    Build --> UI
    UI --> Fill
    UI --> Editing
    UI --> Dates
```

技术栈图中的连线表示工具或能力的支撑关系。当前 `check` 执行类型、依赖边界和文档检查；Playwright 已验证最小填报闭环、真实压缩包消费与桌面 / 移动交互。临时用例执行后删除，验证结论保留在 TODO。源码开发、库构建与示例站构建的具体配置见 [README 的构建流程](../README.md#vite-配置与构建流程)。

工具和依赖版本以各工作区 `package.json`、[锁文件](../bun.lock)为准。

渲染器字段和设计器界面的通用 UI 组件统一采用 [shadcn/ui](https://ui.shadcn.com/docs) 的 [Base UI 版本](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)，按需将 TypeScript / TSX 组件源码纳入所属包维护。渲染器已适配按钮、输入、多行、单选、多选、下拉、开关、分组卡片、表格、分隔线及日历组合，调整命名空间与弹层容器，使用官方默认的 Lucide 图标；数字输入使用 Base UI NumberField，并复用官方 Input 外观。设计器复用公开的渲染器 UI，并增加 Tabs、Tooltip、Dialog 与内部 Dropdown Menu，固定同一 shadcn 提交；Tabs 的方向属性选择器适配当前 Base UI，保留其键盘行为。来源、固定提交和许可随[渲染器声明](../packages/renderer/THIRD_PARTY_NOTICES)和[设计器声明](../packages/designer/THIRD_PARTY_NOTICES)一同打包。Schema、字段注册、值控制与设计状态由 FormBraid 实现。

接入组件时优先保留 shadcn 官方默认外观，当前采用 Base Nova 样式与自定义「雾蓝（Mist Blue）」主题。颜色通过 shadcn 语义变量统一配置：近中性蓝灰底色、低饱和蓝色主色和浅蓝灰交互背景，配齐浅色 / 深色模式，错误保留官方红色；这不是官方主题预设。宽高、内外边距、圆角、焦点和禁用等状态结构沿用官方声明，不主动重新设计；仅为 `formbraid` 样式作用域与变量前缀、实例内弹层、表单绑定和字段布局做必要适配。默认按钮与输入框高度为 32px、复选框与单选框为 16px，日历单元为 28px，尺寸跟随所选官方样式，不额外统一放大。

库样式放在所属包的 `style/`，不与 `ui/` 的 TSX 混放。`renderer/src/style/index.css` 负责聚合，`theme.css` 保存雾蓝主题的浅色 / 深色变量与 Tailwind 映射，`ui.css` 保存按需纳入的官方样式与组件类组合，`renderer.css` 处理根内浏览器默认值归一化、字段与响应式布局，`repeater.css` 处理子表单布局与字段集成，`sizing.css` 只处理显式选择的小 / 大尺寸表单控件。`designer/src/style/index.css` 聚合 renderer 的公开 CSS 及本包新增样式，`ui.css` 维护新增通用控件，`designer.css` 负责三栏、画布选择、结构嵌套及属性面板排列；主题值仍只在 renderer 定义，设计器构建映射引用其公开变量。

两包各用 `style/entry.js` 桥接库 JS 与 CSS 构建，`style/css-module.ts` 生成 CSS 公开子路径所需的空模块声明。独立填报导入 `@formbraid/renderer/styles.css`；使用设计器 UI 或混合使用时导入 `@formbraid/designer/styles.css`，它已包含共享样式。宿主无需配置 Tailwind 或运行 shadcn CLI，不导入全局 Preflight。图标使用 Lucide，动画 CSS 仅在构建时编译。

`ui/` 维护基础组件、`UiRoot` 与 `portal-container.ts` 弹层容器上下文，不读取 Schema 或表单实例；`fields/` 负责字段适配及只读格式化；`state/` 负责字段注册、实例组装、祖先状态与 RHF 值映射和控制；跨职责使用的 JSON / 诊断函数放在 `shared/`。渲染器和设计器共用 UiRoot 主题与实例内弹层机制，设计器通过 `@formbraid/renderer/ui` 复用按钮、输入、选择与 Card 等公开组件。渲染器以多入口构建共享代码，确保主入口与 UI 子入口使用同一弹层上下文。按职责归类，不为文件数量或行数机械拆分模块。保持四包结构，首版不单独发布 UI 包；跨包复用仍遵守公开导出与依赖边界，`core` 不引入 UI 依赖。

设计器 `components/` 组合画布、面板及操作条；`drag/` 按上下文、注册 hooks、退出浮层与事件编排拆分，注册和浮层不反向导入编排入口。`state/` 维护与浏览器无关的结构 / 历史 / 几何计算及受控控制器，`shared/node-focus.ts` 维护实例范围内的可见操作入口查询。属性单选和下拉共用类型保真的 token 映射，结构调整不增加公开 API。恢复焦点时显式保留目标引用，即使目标已经被菜单聚焦、重复 focus 不触发事件，也不丢失后续撤销时的焦点依据。

依赖选型随实际功能与成本复核，清理未使用或职责重复的依赖。通用 UI 按组件使用其公开入口；日期等较重能力若增加普通表单成本，应调整导入或加载方式，并保持默认接入简单。库构建外置依赖只是交付方式，验收仍计入宿主最终加载的依赖代码与 CSS。

### 包依赖架构图

箭头表示“依赖”。四个包的入口、构建和依赖边界已建立，节点中的功能职责属于首版实现目标。

```mermaid
flowchart TB
    Demo["apps/demo<br/>示例应用"]
    Host["业务项目<br/>独立填报的接入方"]
    Designer["designer<br/>画布 / 属性编辑 / 撤销重做"]
    Renderer["renderer<br/>字段 / 渲染 / 填报状态"]
    Compat["compat-v3<br/>旧 VForm JSON 转换"]
    Core["core<br/>协议 / 数据路径 / 值与校验"]
    Demo --> Designer
    Demo --> Renderer
    Demo --> Compat
    Demo --> Core
    Host --> Renderer
    Designer --> Renderer
    Designer --> Core
    Renderer --> Core
    Compat --> Core
```

示例工作区声明四包依赖，当前页面演示 core、renderer、设计器基础编辑与通用 UI；设计器示例模块按导航懒加载，兼容包仍为骨架。业务项目只需要填写时，接入 `renderer` 对应的 `@formbraid/renderer` 及其 `core` 依赖即可；设计器和旧 JSON 转换工具按需加入。包依赖图描述组件库分层，Vite 所在的构建工具层负责将这些模块生成产物。

| 包 | 职责与依赖 |
|---|---|
| `@formbraid/core` | 协议、遍历、值与校验契约、简单规则；不依赖 React、UI 或旧 VForm |
| `@formbraid/renderer` | 字段、注册、渲染、值控制、自适应与只读；依赖 core |
| `@formbraid/designer` | 字段面板、画布、属性和编辑历史；依赖 core 与 renderer |
| `@formbraid/compat-v3` | 可选旧 JSON 转换与诊断；依赖 core，不依赖旧 Vue 运行环境 |

核心和渲染器不反向引用设计器或兼容模块，原生核心不读取 `widgetList / formConfig / options`。React Hook Form 是填报值的唯一来源；当前 Schema 由宿主持有，Zustand 按设计器实例保存选中 ID、操作诊断和已接受修改的历史快照，不保存当前填写值。拖拽使用 `@dnd-kit/core@6.3.1` 的 DndContext、指针 / 键盘传感器与放置区域；结构变化在放下时统一校验，不在悬停阶段修改 Schema。历史为本实例的内部能力，不额外发布通用命令引擎、服务总线或工作流平台。

### 字段扩展

`FormDesigner`、`FormRenderer` 均接受可选 `fields: FieldDefinition[]`，默认为 `[]`。内置与追加字段使用同一契约；追加字段使用 `namespace:name` 标识，按实例注册，重名报错，不覆盖内置定义、不修改全局状态。仅支持 `kind: "field"` 的叶子字段。

`FieldDefinition` 已由 `@formbraid/renderer` 导出，默认组件类型仅允许追加字段标识；包内的内置定义使用同一契约：

| 属性 | 约定 |
|---|---|
| `component` | 必填，稳定且唯一的组件标识，如 `acme:money` |
| `label` | 必填，字段面板名称；节点标签另存于 `label.text` |
| `render` | 必填，返回 React 内容 |
| `defaultValue` | 必填，JSON 默认值；每个节点、子表单行分别复制 |
| `defaultProps` | 可选，JSON 对象，只补缺失属性，节点显式值优先 |
| `validate` | 可选，`validate(value, props)` 同步返回错误文案或 `undefined`；只约束值合法性 |
| `properties` | 可选，纯数据属性编辑描述 |

`render` 接收 `value / onChange / onBlur / inputRef / readOnly / disabled / error / props`，以及 `id / size / required / labelledBy / describedBy / choices`。`size` 为全局 `sm / default / lg`，自定义控件按需映射。`onChange` 接收下一个 JSON 值；`inputRef` 接收可聚焦 HTMLElement 或 `null`；`error` 为首条 Diagnostic 或 `undefined`。控件应使用传入的 ID、标签和描述关联，遵守只读、禁用、键盘与焦点约定。渲染器统一提供标签、帮助和错误包装，并向渲染函数传递独立数据副本；控件渲染异常转为字段诊断并阻止校验成功。

`properties` 为只读 `{key, label, control, options?}` 数组。`control` 支持 `text / number / boolean / select`，select 必须提供静态 `{label, value}` 选择项，其余控件不声明 options；值仅接受 JSON 基础类型。`key` 对应 `props` 的直接属性，不解析脚本或嵌套路径。当前已映射为设计器属性控件，也可通过高级 JSON 编辑 `props`。重复属性键、空白标签及同类型同值的重复选项会报错；select 在界面内部以选项序号编码，保留 `0 / "0" / false / null` 的区别。

`@formbraid/renderer` 公开 `checkFieldDefinitions(input)`，返回 `{fields, errors}`，检查渲染函数与属性描述并复制描述数据；它不替代 core 的完整注册校验。组件还通过 `createValueContext` 检查字段标识、重名、JSON 默认数据和同步校验器。两端在首次挂载时读取注册，默认值与默认属性保存实例快照；改变字段注册需重建组件实例。

设计器将描述映射为控件；运行入口不导入属性编辑器。核心只消费纯数据与框架无关的同步校验能力，不依赖 React 字段定义。字段函数、注册状态和自定义属性编辑器不进入 Schema；自定义容器、通用 codec 和插件生命周期延后。

## 4. 首版协议

原生协议按职责拆分，不复用旧 `options` 大对象：

| 位置 | 属性 |
|---|---|
| 根结构 | 必填 `format / schemaVersion / nodes`；可选 `metadata / settings / rules / extensions` |
| 节点标识 | `id / kind / component` |
| 绑定、显示 | `binding.path / label / state / view` |
| 默认、选项、校验 | `initialValue / choices.items / validation` |
| 专有配置、子节点 | `props / children` |
| 扩展数据 | 根与节点的 `extensions`，按命名空间保存 JSON 对象 |

`kind` 为 `field / layout / display / collection`。首版组件为 `text-input / text-area / number-input / radio-group / checkbox-group / select / toggle / date-picker / grid / grid-column / card / text / divider / repeater`。

ID 全表唯一，`kind` 与组件角色一致。`grid` 只容纳 `grid-column`；列与卡片不创建数据作用域；`repeater` 创建行作用域且不能嵌套；叶子字段和展示节点不能含子节点。布局不绑定值，同作用域禁止重复或前缀冲突的绑定路径。路径按字面量段解析，`["a.b"]` 与 `["a", "b"]` 不同。

绑定路径必须是非空字符串数组，各段不能为空；Schema 路径不含数组下标。字段和子表单必须声明 `binding`，布局和展示节点不能声明 `binding / initialValue / choices / validation`。布局和子表单必须声明 `children`（可为空数组）；字段和展示节点连空 `children` 也不能声明。`grid-column` 只能直接位于 `grid` 内。不同子表单的行作用域可使用相同路径，根作用域的子表单绑定本身仍参与路径冲突检查。

`state` 默认 `{visible: true, readOnly: false, disabled: false}`；`label.text` 保存文本，标签位置、对齐、宽度继承 `settings.label`，默认 start / start / 100px；控件尺寸默认 default，密度默认 comfortable，`view.devices` 默认 desktop/mobile，`settings.responsive.mobileBreakpoint` 默认 768px。

布局的隐藏、只读和禁用向下生效，子节点不能用 `true` 可见或 `false` 只读 / 禁用解除祖先约束；有效终端为节点与全部祖先 `view.devices` 的交集。全表只读始终优先。状态不改写 Schema、默认值或当前填写值。

Schema 只保存 JSON 声明，填报值单独存储，错误、选中和子表单行 ID 属于实例状态；值与配置不含 `Date / File / undefined / NaN` 或函数。首版无通用 `dataSources / events`、codec 或业务档案。

### 节点配置、选项与校验声明

内置 `props` 仅接受下表属性；省略时由后续运行组件使用默认行为，协议存取不填充默认配置。像素尺寸使用有限数值，计数使用安全整数。

| component | props | 约束与默认行为 |
|---|---|---|
| `text-input` | `placeholder?: string` | 占位提示默认空 |
| `text-area` | `placeholder?: string`、`rows?: number` | 行数为正整数，默认 3 |
| `number-input` | `placeholder?: string`、`step?: number` | 步长大于 0，省略时不额外约束步长 |
| `radio-group / checkbox-group` | `orientation?: "horizontal" / "vertical"` | 默认 horizontal |
| `select` | `placeholder?: string`、`clearable?: boolean` | 默认允许清空 |
| `toggle` | `text?: string` | 开关旁文案默认空 |
| `date-picker` | `placeholder?: string`、`min?: string`、`max?: string` | 有效 `YYYY-MM-DD` 日期，0001–9999 年，min 不得晚于 max |
| `grid` | `gap?: number` | 24 列网格，间隔为非负像素数，默认 16 |
| `grid-column` | `span?: number` | 1–24 的整数，默认 24 |
| `card` | `title?: string`、`description?: string` | 纯文本，默认空 |
| `text` | `content?: string` | 纯文本，默认空；不解析 HTML |
| `divider` | `text?: string` | 分隔线文案默认空 |
| `repeater` | `initialRowCount?: number`、`maxRows?: number`、`addLabel?: string` | 行数语义见下文，新增按钮默认“新增一行” |

`label` 为 `{text, help?, position?, align?, width?}`；`text / help` 是字符串，`position` 为 `start / top`，`align` 为 `start / center / end`，`width` 为非负像素数。`settings.label` 只接受 `position / align / width`。`settings.size` 为 `sm / default / lg`，分别对应小、默认和大尺寸；默认保留现有控件样式，尺寸与字段间距独立。`settings.density` 为 `comfortable / compact`，`settings.responsive.mobileBreakpoint` 必须大于 0；`view.devices` 是无重复的 `desktop / mobile` 数组，空数组表示两端均不展示。`metadata` 是自由 JSON 对象。

仅单选、多选、下拉可声明 `choices: {items: [{label, value, disabled?}]}`。标签为字符串，值为字符串、有限数值或布尔值，`null` 专用于空选择；`1`、`"1"`、`false` 保留各自类型。同类型同值的选项不能重复；省略 choices 表示无静态选项。默认选中值不要求属于当前选项列表，协议解析不执行填写校验。

`validation` 使用以下可选属性，不接受脚本或正则表达式：

| 适用节点 | 支持属性 | 声明约束 |
|---|---|---|
| 所有字段、子表单 | `required?: boolean` | 省略为 false |
| 单行、多行 | `minLength / maxLength / format` | 长度为非负整数；格式为 `email / url` |
| 数字 | `min / max` | 有限数值 |
| 多选、子表单 | `minLength / maxLength` | 数组项数，为非负整数 |
| 追加叶子字段 | 上述通用属性 | 按实际值类型应用；还可由字段定义提供同步校验 |

同一声明中下限不得超过上限。解析器检查声明及节点初始值的基础类型，子表单初始值检查为对象数组；行内业务值补全、必填、长度、范围、格式及自定义函数的实际校验由值与校验 API 执行。日期边界、输入步长等组件属性的交互行为随渲染器实现。

```json
{
  "format": "formbraid",
  "schemaVersion": "1.0.0",
  "nodes": [
    {
      "id": "name_field",
      "kind": "field",
      "component": "text-input",
      "binding": { "path": ["name"] },
      "label": { "text": "姓名" },
      "validation": { "required": true }
    }
  ]
}
```

对应业务值为 `{"name":"张三"}`。文本为字符串或 `null`，数字为有限数值或 `null`，开关为布尔值或 `null`，日期为 `YYYY-MM-DD` 日历日期字符串或 `null`；选择值保留基础类型，多选和子表单为数组，不自动将日期转为 UTC 时间点。

初始化依次使用已有值 → 节点 `initialValue` → `FieldDefinition.defaultValue`，注册默认值包含内置类型空值。只补缺失键，保留显式 `0 / false / "" / null / []`；隐藏、只读和禁用不清值。

内置默认值：单行、多行为 `""`，数字、单选、下拉和日期为 `null`，开关为 `false`，多选为 `[]`。路径中间层可缺失并补为对象；已有 `null`、数组或其他非对象中间值报错，不将其覆盖。

子表单仅缺少键时按显式初始数组或 `props.initialRowCount` 创建行，已有 `[]` 保持为空。初始行数默认 1，`maxRows` 省略为不限、显式 0 为不允许行；两者须为非负安全整数，初始行数超过上限报错。显式 `initialValue` 数组（包括 `[]`）优先于 `initialRowCount`，解析时用其长度检查上限；否则使用声明的初始行数或默认 1。内部行 ID 不进入业务值。

初始化时逐行补齐缺失字段，每个默认值独立复制。一次创建按行数配置自动生成的行合计最多 10,000 行，超过返回诊断；显式提供的行数组不占用此生成额度，仍须遵守 `maxRows`。`maxRows` 是结构上限，在初始化、回填和校验中始终检查，包括隐藏的子表单。

`format` 固定为 `formbraid`，首版 `schemaVersion` 为 `1.0.0`，与包版本独立。只接受明确支持的版本；新增可选能力使用次版本，改变已有属性、类型或语义使用主版本并提供显式迁移；旧库不猜测未来版本。`extensions` 省略时按空对象处理，未知命名空间在原生存取和编辑中原样保留，不执行规则或进入提交值，也不能将不支持的旧业务配置移入其中来宣称兼容。

### 简单联动

根 `rules` 使用存在的节点 ID：一个根字段作为条件，作用于一个或多个根字段的 `visible / required / readOnly`；每个目标属性最多一条规则。比较符为 `equals / notEquals / isEmpty`，基础值比较保留类型，空值为缺失、`null / "" / []`，不含 `0 / false`。

“根字段”包含布局内、但不在子表单行内的叶子字段。规则 ID 在规则集合内唯一，与节点 ID 分开管理；`targets` 非空且不能重复。`equals / notEquals` 必须声明基础类型或 `null` 的 `value`，`isEmpty` 不声明 `value`。`then` 必填，`else` 可省略，两分支合起来至少声明一个布尔状态属性；冲突检查覆盖两个分支。当前核心检查规则声明与引用，并根据业务快照计算状态覆盖，供渲染与填写校验共用。

```json
{
  "id": "show_reason",
  "when": { "fieldId": "choice_field", "operator": "equals", "value": "other" },
  "targets": ["reason_field"],
  "then": { "visible": true, "required": true },
  "else": { "visible": false, "required": false }
}
```

规则只读值、计算运行状态，不改写 Schema 或字段值。每次从基础状态重算，else 缺省或分支内未声明的属性均回到基础状态；规则可覆盖目标字段自身的基础状态，祖先隐藏 / 只读 / 禁用与节点终端范围仍向下约束，全表只读始终生效。条件源即使隐藏也读取其保留值；多个规则读取同一快照，只改变状态，因此状态依赖循环不需要迭代，不受规则排列顺序影响。子表单行内、跨行联动和表达式引擎延后。

### 原生协议 API（已实现）

`@formbraid/core` 导出以下入口及对应 TypeScript 类型：

| 入口 | 行为 |
|---|---|
| `parseSchema(input, options?)` | 检查未知输入，成功返回 `{schema, diagnostics: []}` 和独立 JSON 快照；失败返回 `{schema: null, diagnostics}` |
| `importSchema(json, options?)` | 解析原生 JSON 文本，随后执行同一套结构检查 |
| `exportSchema(input, options?)` | 重新验证后返回 `{json, diagnostics: []}`；失败 `json: null`，使用两空格格式化 |
| `walkSchema(schema, visit)` | 遍历已解析的 Schema，按深度优先、文档顺序回调 `(node, {path, parent, scopeId})` |

`options.customFields` 是本次允许的追加叶子字段标识数组，默认 `[]`，例如 `['acme:money']`。每段以小写字母开头，可包含小写字母、数字和连字符；重复注册报错。未知组件（包括未声明的命名空间标识）拒绝解析；追加字段的 `props` 接受 JSON 对象。此选项只确认协议标识，不提供字段渲染、注册默认值或自定义函数校验。

遍历上下文 `path` 指向当前 Schema 节点，`parent` 为直接父节点或 `null`；`scopeId` 在根作用域为 `null`，子表单行内为子表单节点 ID。子表单节点本身仍属于父作用域。遍历不复制或修改节点，回调应避免在遍历期间改变树结构。

根、节点及内置配置的未知标准属性报错；开放数据使用 `metadata`、追加字段 `props` 或命名空间 `extensions`。原生存取保留省略项及所有扩展数据，不静默删属性或将空值转换成默认值。对象输入必须为普通数据对象，不接受访问器、非枚举属性、符号键、稀疏数组、数组额外属性、非 JSON 实例及循环引用；最大嵌套深度为 128（根深度为 0）。共享引用按值复制，`__proto__` 等字面量键安全保留。错误路径相对 Schema 输入；JSON 文本语法错误位于根 `[]`；选项错误位于 `['options', ...]`。可定位节点的结构错误包含 `nodeId`。

## 5. 接入接口

### 值与校验 API（已实现）

`@formbraid/core` 导出 `createValueContext(schema, initialValues?, options?)`。先检查协议、字段定义和初始业务值，再补默认值并建立固定重置基线；成功返回 `{context, errors: []}`，失败返回 `{context: null, errors}`。初始值默认 `{}`，必须为 JSON 对象，仅接受 Schema 绑定的业务路径，不接收元数据或未绑定业务键。

| context 方法 | 行为 |
|---|---|
| `getInitialValues()` | 返回初始化值与默认值合成的独立基线快照，每次复制 |
| `mergeValues(currentValues, partialValues)` | 同步返回 `{values, errors}`；对象递归合并、数组整体替换，失败 `values: null`；两份输入均不修改 |
| `validateValues(values, options?)` | 同步返回 `{valid, values, errors}`；成功返回校验所用快照，失败 `valid: false, values: null` |

context 不保存当前填写状态，调用方将当前值传给合并或校验方法；React 填报以 React Hook Form 为唯一值来源。修改输入 Schema、注册的默认数据、初始值或返回快照都不会改变内部协议与基线。

初始化及回填只执行 JSON 合法性、绑定路径、基础类型、子表单行数上限和自定义合法性检查，不执行必填、长度、数值范围或格式规则。回填在副本上合并并检查完整结果，任何错误均不返回合并值；不会再次补默认值，替换数组中的新行也不会自动补齐字段。回填不改变基线；缺失字段留给后续填写校验处理。

`options.fields` 为可选的只读 `ValueFieldDefinition[]`，默认 `[]`。每项提供 `component / defaultValue` 和可选 `defaultProps / validate`，不包含 React 类型；命名与重复检查沿用追加字段约定，注册仅作用于本次创建。默认值必须为合法 JSON，属性默认值必须为 JSON 对象。同步校验函数接收值副本与合并后的属性副本，节点属性优先于注册默认属性；返回非空错误文案或 `undefined`，异常与非法返回值转为诊断。隐藏字段仍执行此合法性检查；缺失值不调用自定义函数，通用必填规则负责检查缺失。

`validateValues` 的选项仅支持 `{device?: 'desktop' / 'mobile'}`，默认 desktop。填写规则根据本次快照的联动结果、节点与祖先基础状态及 `view.devices` 决定是否执行；联动 required 覆盖节点的基础必填状态。隐藏字段跳过填写规则，类型和自定义合法性检查继续执行；只读、禁用继续参与可见字段的填写校验。

必填空值为缺失、`null / "" / []`，`0 / false` 不为空。字符串长度按 Unicode 码点、数组长度按项数计算；显式 `minLength` 会检查空字符串或空数组，缺失及 `null` 在非必填时跳过填写约束。数值上下限包含边界；非空字符串的 `email / url` 格式由 Valibot 检查，URL 要求绝对地址，空字符串由必填或长度规则处理。日期基础类型要求真实的 `YYYY-MM-DD` 日历日期，不转换时区或隐式转型。

值输入使用与协议相同的严格 JSON 检查与深度边界；默认值合成、合并后的结果也重新检查。诊断路径为包含字面量字符串段和行下标的完整业务路径，注册及选项错误位于 `['options', ...]`；能定位字段或子表单时提供 `nodeId`。

### 规则求值 API（已实现）

`@formbraid/core` 导出 `evaluateRules(schema: Schema, values: JsonObject): ReadonlyMap<string, RuleEffect>`。与 `walkSchema` 一样，Schema 必须已通过解析，values 必须是已检查的 JSON 业务对象；本函数只计算规则覆盖，不执行输入验证、自定义校验或默认值补全；未知输入先交给协议 / 值 API。

返回 Map 以目标字段节点 ID 为键，仅包含当前命中分支声明的 `visible / required / readOnly` 覆盖；多个规则对同一目标的不同属性合并。未声明属性留给调用方恢复基础状态，祖先、终端与全表只读约束由最终状态合成处理。每次求值返回独立 Map 与覆盖对象，不修改 Schema 或业务值。`validateValues` 自动复用此求值，再合成有效显隐与必填；宿主无需额外传状态。

### React 渲染接口（已实现）

当前 `FormRenderer` 支持八种基础字段、实例级追加叶子字段、`grid / grid-column / card / text / divider`，以及单层 `repeater` 和根字段 `rules`。布局可嵌套且不创建业务作用域；子表单字段路径相对于每行对象。非法 Schema（含嵌套子表单、非法联动引用或冲突）、注册和初始业务值显示完整路径的配置诊断，ref 为 null。根节点可附加 `className / style` 以适配宿主主题。

渲染器订阅条件源的 RHF 内部名称，根据当前值计算目标的有效显隐、必填与只读。订阅名称在实例内固定；状态覆盖不持久化到 Schema 或业务值。用户编辑、回填和重置后同步重算校验，条件变化使已验证字段的填写错误及时出现或消失；首次失焦前不提前展示全表填写错误。事件仍只报告业务值变化的路径。控件回调在执行时重新解析当前有效状态，即使自定义控件持有旧回调，也不能绕过最新隐藏、只读、禁用或全表只读约束。

全局尺寸通过 `settings.size` 传入字段的 `FieldRenderProps.size`，内置控件、日期触发器和子表单新增按钮统一消费；自定义字段自行适配。仅显式 `sm / lg` 增加表单尺寸样式，默认及独立通用 UI 保持原样；控制属性放在实际控件上，避免嵌套渲染器或相邻实例之间继承错误尺寸。标签位置、宽度与对齐的优先级保持为节点覆盖全局，密度仅控制字段间距。间距由 renderer 样式中的共享布局定义维护，填写端根与设计画布各自持有密度，避免多实例或嵌套预览串扰：comfortable 为 1.5rem、compact 为 1rem，根列表、分组与栅格列、子表单内部列表共用。栅格默认值固定 16px，不随宿主根字号变为其他像素值，显式非负 gap（含 0）优先；移动堆叠不改变该值。Card 的内边距与区块间隔沿用官方默认样式。

桌面栅格使用 24 列，列宽遵守 `props.span`，省略时为 24；间隔默认 16px，显式 0 保留。移动端将每个栅格改为单列，所有列依文档顺序纵向排列，包括嵌套栅格。默认依据渲染器容器宽度而非视口宽度切换；宽度小于断点时为 mobile，等于断点时为 desktop，指定 `device` 可覆盖自动测量。切换时保留字段值，仅状态变化不触发值事件。

分组沿用 shadcn Card 默认样式，标题和描述与分组建立无障碍关联；`text`、分组标题 / 描述和分隔线文案均为纯文本，不解析 HTML。仅含展示节点或空布局的表单可正常加载，不误报空白表单。

子表单桌面使用 shadcn Table，每个有效可见的直接子节点占一列，嵌套布局在单元格内保留结构；宽表在自身容器内横向滚动。移动端使用每行一个 Card，按文档顺序展示子节点。上下移动、删除及新增按钮均可键盘操作，每行字段关联字段标签和当前行号。全表或祖先只读时隐藏行操作，禁用时保留禁用按钮与字段；隐藏不删除值。

新增行独立复制行字段默认值，检查合法性后原子写入，失败保留原行及 ID 并报告未来行的业务路径；所有行均可删除，不保护默认行。`props.maxRows` 达到上限后禁止新增，显式 0 配合空初始行可禁止所有行；填写约束 `validation.minLength / maxLength` 在校验时检查。行顺序与字段值均保存在 RHF，内部字段名称使用稳定行 ID，重排不交换控件身份。普通编辑和重排保留 ID，显式数组回填及重置重建 ID，删除后不复用；业务中的 `id` 等键不作为内部 ID，不受行操作改写。

| 入口 | 契约 |
|---|---|
| `FormRenderer` | `schema`，可选 `initialValues / mode / device / onValuesChange / fields` |
| `getValues()` | 同步返回独立业务值快照 |
| `setValues(partialValues)` | 同步返回 `{ok, errors}`，合并对象、替换显式数组，保留空值 |
| `validate()` | Promise 返回 `{valid, values, errors}`；成功为独立快照和空错误数组，失败 `values: null` |
| `reset()` | 恢复初始值与默认值合成的基线，清理填写错误并重建行 ID；仍挂载的根控件渲染故障需修复后重建实例 |

宿主通过 `FormRendererHandle` 类型的 React ref 调用四个控制方法。`mode` 为 `edit / readOnly`，默认 edit；`device` 为 `auto / desktop / mobile`，默认 auto，以容器宽度和 Schema 断点决定终端。内置字段只读时显示文本，自定义字段接收 readOnly 并负责自身呈现。控件失焦检查当前行的本字段；调用 validate 时按文档和行顺序将焦点移到首个可聚焦错误字段，空数组的必填 / 长度错误定位到子表单分组，之后的值变化会重新检查填写错误。错误用节点 ID 与完整业务路径区分各行，重排和删除会重新定位或清理。

回填先校验全部补丁路径及合并结果的基础类型，再原子写入。无法定位、类型非法或超过行数上限时 `ok: false`，原值和内部行 ID 全部不变；成功 `ok: true, errors: []`。回填不因其他字段未填而失败，不重用默认值或修改重置基线；必填、长度等填写规则留给 `validate()`。

`schema / fields / initialValues` 仅用于首次初始化，后续变更不覆盖实例，异步数据使用 `setValues`；切换表单由宿主更换 React key 重建实例。`mode / device / onValuesChange` 使用最新属性。当前值始终保存在 RHF，使用内部安全名称映射字面量业务路径；对象值在 RHF 内使用无原型副本，避免其克隆过程改变 `__proto__` 等合法 JSON 键。对外只返回独立业务值快照，不暴露内部名称。

`onValuesChange` 唯一载荷为 `{values, changedPaths, origin}`：独立值快照、完整业务路径数组的列表、`user / hydrate / reset` 来源。根字段编辑报告 binding.path，行内字段编辑报告包含当前数字行下标的完整路径；行新增、删除、重排和显式数组回填 / 重置报告子表单绑定路径。一次操作的多个变化路径按 Schema 深度优先的文档顺序排列。初始化、业务值无变化的操作及仅状态变化不发事件；即使数组业务值相同，显式数组回填仍重建行 ID。

日期字段使用本地日历日期格式化为 YYYY-MM-DD，不执行 UTC 转换；选择界面遵守 props.min / max。字段适配层延后日期触发 / 清空按钮的鼠标焦点转移，先执行 click，避免失焦错误插入导致按钮移位；UI 仅转发事件，键盘仍使用控件原有焦点行为。日期块在字段实际渲染时加载，基础表单不请求 DayPicker / date-fns 代码。主题与弹层位于实例根内，CSS 限定在 formbraid 范围；CSS 子路径有独立空模块类型声明，无需宿主配置 Tailwind 或补充样式模块声明。

类型检查始终生效，自定义字段先检查 JSON 合法性再执行同步 `validate`。填写规则仅对有效可见字段执行，祖先或终端隐藏均算隐藏；只读、禁用字段保留值，仍参与类型及可见字段的填写规则校验。`validate()` 的校验和返回值来自同一快照，失败不得提交。

统一诊断为 `{code, severity, message, path, nodeId?}`，`severity` 为 `error / warning`，`path` 相对于当前 API 输入或值快照；可定位到节点时提供 `nodeId`。Schema、注册、回填和导入错误均需有位置，内部异常不直接作为用户文案。

### 设计器 UI 基础（已实现）

`@formbraid/designer` 导出 `DesignerFrame`、Tabs、Tooltip、Dialog 及其组合部件，供 FormDesigner 或宿主组合通用布局与交互。已有按钮、输入、选择、Card 等通过 `@formbraid/renderer/ui` 公开入口复用；独立使用弹层时放在 `UiRoot` 中，Tooltip 还需 TooltipProvider。DesignerFrame 已提供这两层容器。

| DesignerFrame 属性 | 当前行为 |
|---|---|
| `toolbar / palette / children / inspector` | 必填 React 内容，分别位于画布标题右侧、左栏、中栏和右栏 |
| `canvasHeader` | 可选 React 内容，放在画布固定标题区内，用于状态及根级选择等辅助操作 |
| `labels` | 可选 `{palette?, canvas?, inspector?}`，覆盖区域及工作区名称；默认“组件 / 画布 / 属性” |
| 其余原生 div 属性 | 透传至 UiRoot，包含 className、style、ref 和无障碍属性 |

三个面板具有独立的无障碍名称，默认填满父容器高度，正文内部滚动；宿主需提供确定高度。宽容器三栏、低于 `64rem` 时按“组件 / 画布 / 属性”按钮切换单个工作区，默认画布。DesignerFrame 仅保存工作区显示状态，不持有 Schema、选中、拖拽或历史，也不会修改子 FormRenderer 的值；窄宽切换会将即将隐藏区域的焦点移到可见入口。新增通用组件沿用 Base UI 的受控 / 非受控、render 组合、状态 className 和焦点契约；Tabs 支持水平 / 纵向，TabsList 支持 `default / line` 与 `activateOnFocus`。DialogContent 默认显示关闭按钮，可设置 `showCloseButton / closeLabel`；DialogFooter 可通过同名属性追加关闭操作。

### 设计器编辑 API（已实现）

`FormDesigner` 及 `FormDesignerProps` 由 `@formbraid/designer` 导出，组件无命令式 ref 接口：

| 属性 | 当前契约 |
|---|---|
| `schema` | 必填 `unknown`，解析为当前受控结构；外部更新传入新对象 |
| `onSchemaChange` | 必填 `(schema: Schema) => void`，宿主接收新快照并传回 |
| `fields` | 可选只读 FieldDefinition 数组，默认为空，首次挂载时注册并保存默认数据快照 |
| `className / style` | 可选，应用于根容器；默认填满宿主确定高度，支持覆盖尺寸 |

字段目录支持八种基础字段、布局、展示、单层子表单及注册字段，按布局、表单、展示和扩展组件分区，各区同时展示两列带图标的按钮，无注册字段时省略扩展区。拖拽从落点确定新增容器和顺序，空画布提供整块放置区域。点击添加时，选中容器则添加子节点，选中叶子则添加同级，未选中时添加到根；按钮保持可拖动，点击目标不合法时提示诊断。栅格只接收栅格列，列只能放在栅格内，行模板内禁止嵌套子表单。ID 全局唯一且只读；业务键在目标根 / 每个子表单行作用域内生成，避开既有路径的首段，防止路径前缀冲突。

画布递归展示实际表单内容，每个字段仅保留真实标签；不额外显示组件标题或常驻卡片外框。悬停显示边框，选中后继续显示真实标签、必填标记及子表单标题，右下横向显示拖动手柄、选父级、上移、下移、复制、删除，首尾位置禁用对应移动按钮。无额外的左上名称标识，不隐藏或替换原标签；操作条静态背景为 50% 不透明度并带 4px 背景模糊，图标使用前景色，悬停或键盘聚焦操作条时改为实底；保留浅色、细边框、轻阴影，操作条绝对定位在节点右下框外，与边框间隔 4px，选中前后节点尺寸与邻居坐标不变。字段和展示节点在所有状态下固定提供 8px 内边距；栅格、栅格列不重复增加内边距，分组沿用 Card 自身留白。设计器纵向节点间距为字段密度间距加 8px，分组和子表单末尾预留操作条空间，避免遮挡帮助文字或被容器裁切。宽度不足时收纳为更多入口，实例内菜单保留全部操作及拖动项，避免被 Card 裁切。所有操作直接定位当前节点，结构变更只发布一个候选；父级选择不产生结构事件或历史。纯键盘可聚焦组件选中并进入操作区；分组直接复用 renderer/ui 的 Card。栅格按 span 和横向 gap 排列，编辑画布纵向间距取配置 gap 与操作条所需节点间距的较大值，移动端单列沿用该留白；预览和 renderer 继续按原始 Schema 渲染。子表单展示行模板。叶子用隔离的 FormRenderer 显示默认值，预览内容 inert 且不进入辅助技术的操作树；节点本身可聚焦选中，回车或空格将焦点送到右下手柄或更多入口；菜单关闭、结构修改与宽度模式切换后恢复到当前可见入口，宿主已回传删除但选中快照尚未同步时等待同步完成。隐藏、只读或禁用节点仍可编辑，画布不模拟完整联动与当前填写状态。叶子预览以节点与全局设置共同作为重建依据，画布整体依据设计器三栏 / 单栏布局统一切换 desktop / mobile，避免窄列触发各自的移动端标签规则。真实效果由宿主将完整 Schema 交给另一个 FormRenderer；Schema 更新后需重建首次读取定义的填写实例。

属性面板分“组件属性 / 表单属性”，没有选中节点时默认进入表单属性，选中节点后默认进入组件属性。全局提供标签位置、对齐、宽度、组件大小与字段间距，写入 `settings.label / size / density`；节点显式标签属性覆盖全局默认，移动端标签仍自动放到上方。全局编辑复用候选校验与受控历史，不改变当前节点选择。组件属性优先显示标签、业务路径、类型化默认值、必填及占位提示，其余配置折叠。路径逐段编辑，属性区移除“应用”按钮；文本、完整合法的数字 / JSON 及完整路径随输入即时发送候选。数字 `-`、`1.`、`1e` 等未完成输入、非法 JSON 和空路径段保留为本地草稿，输入过程中不发送无效候选，失焦时提示错误。添加空路径段只修改草稿，填写完整或移除后自动校验更新。中文组合输入结束后再发送；宿主回传本次修改时保留输入原文、JSON 格式及光标，外部属性变化和历史回放仍同步。声明式扩展属性支持四种 control。每次修改生成候选，通过 `parseSchema` 与 `createValueContext` 检查完整结构、业务路径及初始值合法性，通过后才发送独立快照。冲突或非法候选保留既有 Schema，面板显示诊断；无变化及单纯选中不触发回调。ID 不变，未编辑的规则、扩展数据及其他配置保留。

内置固定短枚举属性直接使用横向可换行的单选组：全局标签位置 / 对齐、组件大小、字段间距，以及节点标签位置 / 对齐、格式校验、选项排列。节点属性额外提供“使用默认配置”，选择后删除对应覆盖属性，保持继承语义。业务选项的默认值、自定义字段声明的 select 控件保持下拉行为；不改变 Schema 或字段类型。单选组复用 `@formbraid/renderer/ui` 追加公开的 RadioGroup / RadioItem，沿用默认外观、受控值和键盘行为。

拖拽覆盖左侧组件新增和画布节点移动。鼠标可从节点主体直接起拖；右下操作条保留独立手柄用于键盘与触屏。主体触屏手势保留原生页面滚动，操作按钮不触发主体拖拽，嵌套节点仅最深层命中组件起拖。叶子完整区域按上、下半部解析前后位置，列表间隙也可命中；容器边缘用于同级排序，内部递归插入最深层，非法内部不回退祖先。容器边缘带为 min(24px, 高度 / 4)，桌面栅格列在同行改用左右边缘与宽度，窄屏改回纵向。相同锚点边界保留 8px 滞后，静止指针和占位区保留稳定落点；离开画布或非法落点清除有效预览。移动支持同层排序与同一业务作用域内跨容器移动。绑定字段禁止在根级与子表单行、不同子表单之间移动，保持业务路径与初始行数据的含义；无绑定的展示节点可跨作用域移动。禁止移入自身或后代；栅格列只在栅格间移动，包含子表单的整棵分组也不能移入行模板。新增按目标作用域分配默认数据，复用相同容器约束；拖动左侧按钮不改变当前选择，成功添加后才选中新节点。指针拖动需超过 6px，左侧按钮和节点手柄均支持空格 / 回车开始与放下、方向键遍历可用位置、Escape 取消；悬停只修改实例内预览，不生成真实 ID、业务键或历史，放下至合法位置只提交一步。图标与名称提示卡以实际指针视口坐标定位，左上角保持在指针右下方各 12px；浮层基点使用起拖前的稳定源位置，键盘沿用目标坐标导航，退出动画从实际浮层位置开始。占位使用已有节点的实测高度，面板新增使用 96px，新增栅格列跨度为 12；相邻节点以约 200ms 过渡让位，布局由实时占位负责，禁用源节点脱流触发的库级滚动补偿，保留边缘自动滚动；落位浮层独立于库的回源滚动流程。系统减少动态效果时禁用上述动画。读屏按落点变化报告父容器、锚点与前后位置，键盘结束后恢复相应操作控件焦点。拖动期间外部结构已变化时拒绝过期操作。拖拽浮层及辅助提示保留在所属设计器主题容器内，不接受其他实例的放置区域。

复制整棵选中子树并插入其后，所有节点重建全局 ID；外层作用域的业务路径按首段分组避重，保留同前缀字段的组合，副本子表单的行内绑定保持原样。行内复制同步复制对应初始行数据，保留显式空值和缺失键。复制涉及的联动以新目标创建独立规则；条件源在副本内时映射到新 ID，否则保留原源，只复制条件源不改变原目标。删除包含全部子节点，移除被删条件源的规则、过滤被删目标，清理无目标规则和行内对应初始数据。其他规则、metadata 和 extensions 保留，扩展中的字符串不猜测为 ID 引用。

添加、属性修改、拖拽、复制和删除统一进入实例历史，最多 100 步，历史保存 JSON 字符串快照与选中 ID。每次实际结构变化算一步，选中、非法候选、无变化、未生效草稿及取消拖动不记历史；新修改清空重做分支。撤销重做仍校验快照并通过同一个 `onSchemaChange` 通知宿主，只有宿主回传候选序列化内容后才推进历史；忽略或抛错不制造历史，延迟接收不覆盖用户后续的选择。不同内容的外部结构替换或非法输入重置历史，相同序列化内容的新对象保留历史。撤销重做恢复选中并丢弃未生效草稿，不保存填写实例的值。

编辑器内支持 Ctrl / Cmd + Z 撤销、Ctrl / Cmd + Shift + Z 或 Ctrl + Y 重做、Ctrl / Cmd + D 复制和 Delete 删除；输入、多行、选择、数字及 contenteditable 控件保留其编辑快捷键。删除或跨容器移动卸载原聚焦按钮时，同步将焦点放回可操作节点或工具栏，避免连续键盘操作落到组件外，也不因恢复焦点滚动页面。

宿主不接收回调结果时仍以传入 Schema 为准；外部替换 Schema 后选中项按 ID 保留，已删除节点取消选中。非法 Schema、注册或缺少回调会显示配置诊断，停止编辑。填写值、字段函数、选中状态和历史不写入 Schema。工具栏“保存 JSON”导出打开窗口时的只读原生 Schema 快照，可复制或下载为 JSON 文件；不保存当前填写值。“加载 JSON”接受文本或本地文件，复用 core 的原生解析与设计器完整默认值合法性检查，不转换旧格式。语法、版本、节点、路径、注册或默认值错误显示路径诊断，保留当前 Schema；合法候选通过同一个 onSchemaChange 发送，实际接受以宿主回传为准。接受后替换算一步历史，选中回到根级并丢弃未生效草稿，支持撤销重做；相同内容不新增历史。忽略或延迟回传保持受控语义，不显示虚假加载成功。

“预览”在本实例弹层容器内，用打开窗口时的完整 Schema 与已注册 fields 创建独立 FormRenderer，支持 PC/H5、填写 / 只读、校验取值和重置。终端和只读切换保留填写值；关闭丢弃，再次打开从默认值开始。填写、行操作、联动和校验沿用渲染器契约，不修改设计器 Schema 或历史；弹层内快捷键不会触发设计器复制、删除或撤销。

### VForm3 导入接口（暂缓，未实现）

| 入口 | 契约 |
|---|---|
| `importVForm(json)` | 返回 `{schema, diagnostics}`；有错误时 `schema: null` |

## 6. VForm 导入边界（暂缓）

VForm3 兼容暂缓，本节仅保留恢复实施时的转换约定，不表示已支持；不纳入当前验收和发布前置条件。计划转换以下组件，其余类型按未支持项报告：

| 旧 `type` | 原生 `component` |
|---|---|
| `input / textarea / number` | `text-input / text-area / number-input` |
| `radio / checkbox / select` | `radio-group / checkbox-group / select` |
| `switch / date` | `toggle / date-picker`，日期仅限首版日期模式 |
| `grid / grid-col / card` | `grid / grid-column / card` |
| `static-text / divider` | `text / divider` |
| `sub-form` | `repeater`，仅基础单层能力 |

- `widgetList / cols` 转为对应 `nodes / children`；字段和子表单的 `options.name` 作为字面量业务键保存。
- `label / defaultValue / optionItems / required / readonly / disabled / hidden` 分别转为标签、初始值、静态选项、基础校验和状态；`hidden` 取反，选项和值保留基础类型。
- 旧布尔、数值与日期值须符合首版契约，不静默转型。静态默认值保留显式空值；默认行数、空数组与行数上限按语义转换，旧上限 0 转为省略 `maxRows`。
- 旧选项显隐仅在能精确表示首版规则、且无额外清值行为时转换。脚本、SQL、远程监听、复杂行权限及其他未支持的非空业务配置给出错误；默认关闭功能和空脚本不因属性存在而阻断；CSS、图标等展示差异给出告警。
- 不修改源对象，不静默丢弃未识别的非空业务配置；有错误时不返回可运行 Schema。原生格式与原 JSON 由宿主分别保留，不提供反向导出。
- 只生成首版内置组件，不根据旧名自动注册自定义字段；宿主传入 `fields` 不会解除导入错误。

迁移依据为 `@zbp/variant-form3@3.1.3`，核对提交 `0854fa3d9c70d1d2162f7a5b31eb3d46ec43ac80`。实现时从源仓库的 `src/components/form-designer/widget-panel/widgetsConfig.js`、`src/utils/util.js`、`src/components/form-designer/setting-panel/propertyRegister.js`、`src/components/form-render/index.vue` 及子表单运行行为核对转换；此范围不代表兼容所有 VForm 版本或业务扩展。

## 7. 首版完成标准

1. 无外部业务服务即可从空白表单完成设计、预览、JSON 保存恢复、填写、校验和取值。
2. 一个追加字段覆盖设计面板、属性编辑、PC/H5 渲染、校验和取值；无需改核心分支，注册隔离且重名报错。
3. 原生 JSON 往返保留结构、业务键和扩展数据；未知版本、组件、结构及绑定冲突明确报错。
4. 默认值、空值、回填、重置、子表单增删重排不丢值；非法回填原子拒绝，快照、事件路径与来源正确。
5. 显隐、只读、禁用的取值和校验遵守上述约定；PC/H5 结果一致，键盘、标签、焦点和错误定位可用。
6. 暂缓：支持范围内的旧 JSON 可用相同业务数据填写，范围外明确报错。此项待恢复 VForm3 兼容后验收，不阻塞当前原生流程。
7. 独立宿主使用组件、Schema 和库 CSS 即可完成基础填报，无需额外配置 Tailwind、全局状态容器或 UI 注册；样式不影响宿主其他区域。
8. 用固定的基础填报、含日期填报、设计器三组示例测量生产产物及初始加载的 JS / CSS，记录 minified / gzip、安装依赖与接入步骤；React / React DOM 单列，异步资源单列，比较日期与设计器增量。基础填报不携带设计器、拖拽或旧兼容代码，体积基线在最小渲染闭环建立，后续变化可解释。
