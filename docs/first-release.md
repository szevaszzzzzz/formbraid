# FormBraid 首版设计

首版目标：快速设计一张表单，并在 React 中完成填报、校验和取值。本文定义实现约定；当前工程状态见 [README](../README.md)，开发任务见 [TODO](../TODO.md)。

## 0. 项目方向与取舍

整个项目以“简洁而不简单的表单设计器与渲染器、极致轻量化、让使用方没有负担”为方向。轻量同时约束运行体积、安装依赖、接入配置、界面认知和维护成本；以下是实现与验收要求，完整表单的实际成本仍待功能落地后验证。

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
| 子表单 | 单层对象数组；新增、删除、默认行、最大行数；PC 表格、H5 卡片 |
| 设计器 | PC 添加、拖拽排序、属性编辑、复制删除、撤销重做、预览、JSON 存取 |
| 渲染器 | PC/H5 自适应、填写、只读、初始值、回填、重置 |
| 校验与联动 | 必填、长度、数值范围、常用格式；根字段触发显隐、必填、只读 |
| 字段扩展 | 按实例追加叶子字段，复用渲染、取值、校验与基础属性编辑 |
| VForm 导入 | 转换上述能力对应的旧 JSON，保留业务键和适用值类型，报告未支持项 |
| 示例 | 一张可编辑表单，串联设计、填写和导入 |

日期只支持日期选择；子表单不支持嵌套、旧行特殊权限和默认行保护。人员、文件、图片、签名、级联、评分、富文本、标签页、合并表格、时间范围、公式、SQL、远程计算、异步业务校验、复杂权限、通用脚本与 H5 设计器均延后。

保存、提交和业务请求由宿主负责，基本使用不要求后端、权限系统或插件平台。

## 2. 界面和使用流程

默认流程：添加字段 → 调整属性 → 预览 → 导出 Schema → 在业务页面渲染。

设计器采用字段、画布、属性三栏。字段按基础、布局、子表单分组，顶部提供撤销、重做、预览和 JSON 存取；业务保存、发布由宿主提供。属性面板优先显示名称、标签、默认值、必填和占位提示，其余支持项折叠。新字段自动生成唯一 ID、业务键及可用默认配置。

PC/H5 共用 Schema 与值模型，默认按容器宽度 `768px` 切换，宿主可指定终端；移动端使用单列和卡片子表单，只读展示文本及列表。使用中性色、单一强调色和统一错误样式，空白表单、未知组件、导入及校验失败应有明确提示。

库独立输出 CSS，宿主无需配置 Tailwind。类名与主题变量使用 `formbraid` 命名空间，基础样式限定在根节点，弹层共享主题容器，不注入全局 Preflight。

## 3. 技术与模块

### 技术栈图

下图按职责展示技术选型。工程工具和 React / Base UI 示例已接通；后续通用 UI 组件采用 shadcn/ui（Base UI 版本），组件源码尚待接入。表单状态、校验、拖拽与日期能力的依赖已安装，正式表单功能仍待实现。

```mermaid
flowchart TB
    Tools["工程基础（已接通）<br/>Bun workspaces：依赖安装与脚本<br/>Node.js：工具运行时"]
    Build["开发与编译（已接通）<br/>Vite：开发服务 / JavaScript 与 CSS<br/>TypeScript CLI：类型检查 / 声明生成"]
    UI["界面基础<br/>React / React DOM / Base UI（示例已接通）<br/>shadcn/ui：组件源码（待接入）<br/>Tailwind CSS / CSS Variables"]
    Fill["填报与校验（待实现）<br/>React Hook Form<br/>Valibot / RHF Resolver"]
    Editing["设计器（待实现）<br/>Zustand / dnd kit"]
    Dates["日期字段（待实现）<br/>DayPicker / date-fns"]
    Tools --> Build
    Build --> UI
    UI -.-> Fill
    UI -.-> Editing
    UI -.-> Dates
```

技术栈图中的连线表示工具或能力的支撑关系。当前 `check` 执行类型、依赖边界和文档检查；Playwright 已用于临时工程验证，Vitest / Testing Library 的正式表单用例待功能实现后执行。源码开发、库构建与示例站构建的具体配置见 [README 的构建流程](../README.md#vite-配置与构建流程)。

工具和依赖版本以各工作区 `package.json`、[锁文件](../bun.lock)为准。

渲染器字段和设计器界面的通用 UI 组件统一采用 [shadcn/ui](https://ui.shadcn.com/docs) 的 [Base UI 版本](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)，按需将 TypeScript / TSX 组件源码纳入所属包维护。shadcn/ui 提供按钮、输入、选择、对话框等基础界面组件；Schema、字段注册、值控制与设计状态由 FormBraid 实现。当前示例直接使用 Base UI，尚未引入 shadcn/ui 组件源码。

接入组件时统一适配 `formbraid` 类名前缀、主题变量与弹层容器，随库构建输出 CSS，宿主无需配置 Tailwind 或运行 shadcn CLI。保持四包结构，首版不单独发布 UI 包；跨包复用仍遵守公开导出与依赖边界，`core` 不引入 UI 依赖。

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

示例站同时消费四个包，用于联调和展示。业务项目只需要填写时，接入 `renderer` 对应的 `@formbraid/renderer` 及其 `core` 依赖即可；设计器和旧 JSON 转换工具按需加入。包依赖图描述组件库分层，Vite 所在的构建工具层负责将这些模块生成产物。

| 包 | 职责与依赖 |
|---|---|
| `@formbraid/core` | 协议、遍历、值与校验契约、简单规则；不依赖 React、UI 或旧 VForm |
| `@formbraid/renderer` | 字段、注册、渲染、值控制、自适应与只读；依赖 core |
| `@formbraid/designer` | 字段面板、画布、属性和编辑历史；依赖 core 与 renderer |
| `@formbraid/compat-v3` | 可选旧 JSON 转换与诊断；依赖 core，不依赖旧 Vue 运行环境 |

核心和渲染器不反向引用设计器或兼容模块，原生核心不读取 `widgetList / formConfig / options`。React Hook Form 是填报值的唯一来源，Zustand 只管理设计状态，每个实例独立创建状态。编辑操作支持撤销重做，不额外发布通用命令引擎、服务总线或工作流平台。

### 字段扩展

`FormDesigner`、`FormRenderer` 均接受可选 `fields: FieldDefinition[]`，默认为 `[]`。内置与追加字段使用同一契约；追加字段使用 `namespace:name` 标识，按实例注册，重名报错，不覆盖内置定义、不修改全局状态。仅支持 `kind: "field"` 的叶子字段。

`FieldDefinition` 由 `@formbraid/renderer` 导出：

| 属性 | 约定 |
|---|---|
| `component` | 必填，稳定且唯一的组件标识，如 `acme:money` |
| `label` | 必填，字段面板名称；节点标签另存于 `label.text` |
| `render` | 必填，返回 React 内容 |
| `defaultValue` | 必填，JSON 默认值；每个节点、子表单行分别复制 |
| `defaultProps` | 可选，JSON 对象，只补缺失属性，节点显式值优先 |
| `validate` | 可选，`validate(value, props)` 同步返回错误文案或 `undefined`；只约束值合法性 |
| `properties` | 可选，纯数据属性编辑描述 |

`render` 接收 `value / onChange / onBlur / inputRef / readOnly / disabled / error / props`。`onChange` 接收下一个 JSON 值；`inputRef` 为可聚焦控件或 `null` 的引用回调；`error` 为首条错误或 `undefined`。渲染器统一提供标签、帮助和错误包装，字段遵守只读、禁用、键盘与焦点约定。

`properties` 为 `{key, label, control, options?}` 数组。`control` 支持 `text / number / boolean / select`，选择项为静态 `{label, value}`；`key` 对应 `props` 的直接属性，不解析脚本或嵌套路径。未声明编辑描述的配置可由宿主提供 JSON `props`。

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

`state` 默认 `{visible: true, readOnly: false, disabled: false}`；`label.text` 保存文本，标签位置、对齐、宽度继承 `settings.label`，默认 start / start / 100px；密度默认 comfortable，`view.devices` 默认 desktop/mobile，`settings.responsive.mobileBreakpoint` 默认 768px。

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

`label` 为 `{text, help?, position?, align?, width?}`；`text / help` 是字符串，`position` 为 `start / top`，`align` 为 `start / center / end`，`width` 为非负像素数。`settings.label` 只接受 `position / align / width`。`settings.density` 为 `comfortable / compact`，`settings.responsive.mobileBreakpoint` 必须大于 0；`view.devices` 是无重复的 `desktop / mobile` 数组，空数组表示两端均不展示。`metadata` 是自由 JSON 对象。

仅单选、多选、下拉可声明 `choices: {items: [{label, value, disabled?}]}`。标签为字符串，值为字符串、有限数值或布尔值，`null` 专用于空选择；`1`、`"1"`、`false` 保留各自类型。同类型同值的选项不能重复；省略 choices 表示无静态选项。默认选中值不要求属于当前选项列表，协议解析不执行填写校验。

`validation` 使用以下可选属性，不接受脚本或正则表达式：

| 适用节点 | 支持属性 | 声明约束 |
|---|---|---|
| 所有字段、子表单 | `required?: boolean` | 省略为 false |
| 单行、多行 | `minLength / maxLength / format` | 长度为非负整数；格式为 `email / url` |
| 数字 | `min / max` | 有限数值 |
| 多选、子表单 | `minLength / maxLength` | 数组项数，为非负整数 |
| 追加叶子字段 | 上述通用属性 | 按实际值类型应用；还可由字段定义提供同步校验 |

同一声明中下限不得超过上限。解析器检查声明及节点初始值的基础类型，子表单初始值检查为对象数组；行内业务值补全、必填、长度、范围、格式及自定义函数的实际校验属于后续值与校验阶段。日期边界、输入步长等组件属性的交互行为也随渲染器实现。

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

子表单仅缺少键时按显式初始数组或 `props.initialRowCount` 创建行，已有 `[]` 保持为空。初始行数默认 1，`maxRows` 省略为不限、显式 0 为不允许行；两者须为非负安全整数，初始行数超过上限报错。显式 `initialValue` 数组（包括 `[]`）优先于 `initialRowCount`，解析时用其长度检查上限；否则使用声明的初始行数或默认 1。内部行 ID 不进入业务值。

`format` 固定为 `formbraid`，首版 `schemaVersion` 为 `1.0.0`，与包版本独立。只接受明确支持的版本；新增可选能力使用次版本，改变已有属性、类型或语义使用主版本并提供显式迁移；旧库不猜测未来版本。`extensions` 省略时按空对象处理，未知命名空间在原生存取和编辑中原样保留，不执行规则或进入提交值，也不能将不支持的旧业务配置移入其中来宣称兼容。

### 简单联动

根 `rules` 使用存在的节点 ID：一个根字段作为条件，作用于一个或多个根字段的 `visible / required / readOnly`；每个目标属性最多一条规则。比较符为 `equals / notEquals / isEmpty`，基础值比较保留类型，空值为 `null / "" / []`，不含 `0 / false`。

“根字段”包含布局内、但不在子表单行内的叶子字段。规则 ID 在规则集合内唯一，与节点 ID 分开管理；`targets` 非空且不能重复。`equals / notEquals` 必须声明基础类型或 `null` 的 `value`，`isEmpty` 不声明 `value`。`then` 必填，`else` 可省略，两分支合起来至少声明一个布尔状态属性；冲突检查覆盖两个分支。当前核心检查规则声明和引用，运行状态计算在布局、子表单与联动阶段实现。

```json
{
  "id": "show_reason",
  "when": { "fieldId": "choice_field", "operator": "equals", "value": "other" },
  "targets": ["reason_field"],
  "then": { "visible": true, "required": true },
  "else": { "visible": false, "required": false }
}
```

规则只读值、计算运行状态，不改写 Schema 或字段值。每次从基础状态重算，分支未声明属性回到基础状态，全表只读始终生效；子表单行内、跨行联动和表达式引擎延后。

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

| 入口 | 契约 |
|---|---|
| `FormDesigner` | `schema / onSchemaChange`，可选 `fields` |
| `FormRenderer` | `schema`，可选 `initialValues / mode / device / onValuesChange / fields` |
| `getValues()` | 同步返回独立业务值快照 |
| `setValues(partialValues)` | 同步返回 `{ok, errors}`，合并对象、替换显式数组，保留空值 |
| `validate()` | Promise 返回 `{valid, values, errors}`；成功为独立快照和空错误数组，失败 `values: null` |
| `reset()` | 恢复初始值与默认值合成的基线，清理错误并重算联动 |
| `importVForm(json)` | 返回 `{schema, diagnostics}`；有错误时 `schema: null` |

宿主通过 React ref 调用四个控制方法。`mode` 为 `edit / readOnly`，`device` 为 `auto / desktop / mobile`。

回填先校验全部补丁路径及合并结果的基础类型，再原子写入。无法定位或类型非法时 `ok: false`、原值全部不变；成功 `ok: true, errors: []`。回填不因其他字段未填而失败，不重用默认值或修改重置基线；必填、长度等填写规则留给 `validate()`。

`initialValues` 仅用于首次初始化，后续变更不覆盖输入，异步数据使用 `setValues`。替换子表单数组重建行 ID，普通编辑与重排保持 ID，删除后不复用；切换表单由宿主重建实例。

`onValuesChange` 唯一载荷为 `{values, changedPaths, origin}`：独立值快照、完整业务路径数组的列表、`user / hydrate / reset` 来源。路径段可含字符串或行下标；初始化、值未变化和仅状态变化不发事件。

类型检查始终生效，自定义字段先检查 JSON 合法性再执行同步 `validate`。填写规则仅对有效可见字段执行，祖先或终端隐藏均算隐藏；只读、禁用字段保留值，仍参与类型及可见字段的填写规则校验。`validate()` 的校验和返回值来自同一快照，失败不得提交。

统一诊断为 `{code, severity, message, path, nodeId?}`，`severity` 为 `error / warning`，`path` 相对于当前 API 输入或值快照；可定位到节点时提供 `nodeId`。Schema、注册、回填和导入错误均需有位置，内部异常不直接作为用户文案。

## 6. VForm 导入边界

首版转换以下组件，其余类型按未支持项报告：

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
6. 支持范围内的旧 JSON 可用相同业务数据填写；范围外行为明确报错，无静默降级。
7. 独立宿主使用组件、Schema 和库 CSS 即可完成基础填报，无需额外配置 Tailwind、全局状态容器或 UI 注册；样式不影响宿主其他区域。
8. 用固定的基础填报、含日期填报、设计器三组示例测量生产产物及初始加载的 JS / CSS，记录 minified / gzip、安装依赖与接入步骤；React / React DOM 单列，异步资源单列，比较日期与设计器增量。基础填报不携带设计器、拖拽或旧兼容代码，体积基线在最小渲染闭环建立，后续变化可解释。
