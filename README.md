# FormBraid · 织表

简洁而不简单的 React 表单设计器与渲染器。以极致轻量化为方向，让使用方在接入、使用和维护上尽量没有负担。具体取舍见[项目方向](./docs/first-release.md#0-项目方向与取舍)，支持范围见[首版设计](./docs/first-release.md)，开发顺序见 [TODO 计划](./TODO.md)。

当前 `core` 已实现原生协议、JSON 存取、默认值、回填合并、基础校验与根字段规则求值；`renderer` 已实现八种基础字段、实例注册、栅格与分组布局、静态展示、单层子表单、根字段显隐 / 必填 / 只读联动，以及 `getValues / setValues / validate / reset`。示例可操作填写、只读、回填、重置、行增删重排和 PC/H5 自适应布局。`designer` 已导出受控的 `FormDesigner`，支持字段添加、结构画布、节点选中、属性编辑及自定义字段属性描述；示例站“表单设计”可查看生成的 Schema，并交给真实渲染器填写验证。拖拽、复制删除、撤销重做及设计器 JSON 存取流程尚未实现，VForm 导入仍为占位。联动仅支持根作用域叶子字段，协议不接受行内 / 跨行联动及嵌套子表单。所有包为 private，npm 命名空间与开源许可待确认。

渲染器与设计器按需适配 shadcn/ui 的 Base UI 组件源码，沿用官方 Base Nova 样式与 Neutral 主题的颜色、尺寸、圆角、间距及状态样式；只为 `formbraid` 样式隔离、实例内弹层和表单集成做必要调整。CSS 独立输出，无全局 Preflight。日期代码在实际渲染日期字段时加载。来源、固定版本与 MIT 许可见[渲染器声明](./packages/renderer/THIRD_PARTY_NOTICES)和[设计器声明](./packages/designer/THIRD_PARTY_NOTICES)，技术与样式约束见[首版设计](./docs/first-release.md#3-技术与模块)。

## 开发

使用 Bun 1.4.3、Node.js 24.22.0；依赖版本以各工作区 `package.json` 与 `bun.lock` 为准。

```sh
bun install
bun run dev
```

开发地址为 `http://127.0.0.1:5173`。全局 Bun 版本不符时，可用 `bunx --package bun@1.4.3 bun install` 和 `bunx --package bun@1.4.3 bun run dev`。

| 命令 | 用途 |
|---|---|
| `bun run check` | TypeScript 严格检查、依赖边界与文档校验 |
| `bun run check:boundaries` | 单独检查各包的声明依赖、源码导入和公开入口 |
| `bun run build` | 四个包的 ESM、类型、CSS 和示例站生产构建 |
| `bun run preview` | 预览生产站，默认 `http://127.0.0.1:4173` |
| `bun install --frozen-lockfile` | 按锁文件安装，供 CI 使用 |

## 代码结构

```text
formbraid/
├─ package.json              工作区和统一命令
├─ tsconfig.base.json        共享 TypeScript 选项
├─ tsconfig.json             各工作区的类型检查引用
├─ apps/
│  └─ demo/
│     ├─ package.json        示例站的 vite / build / preview 命令
│     ├─ vite.config.ts      示例站 Vite 配置在这里
│     ├─ index.html          网页入口
│     └─ src/                示例页面
├─ packages/
│  ├─ core/                  协议、值与校验
│  │  └─ src/
│  │     ├─ index.ts         统一公开入口
│  │     ├─ types/           按职责拆分的公开类型
│  │     ├─ schema/          协议解析、导入导出与遍历
│  │     ├─ values/          值上下文、路径、默认值与校验
│  │     ├─ rules/           根字段规则求值，供渲染与校验共用
│  │     └─ shared/          共用的 JSON 与日历日期检查
│  ├─ renderer/              React 渲染器、字段与样式
│  │  └─ src/
│  │     ├─ FormRenderer.tsx 公开组件与实例入口
│  │     ├─ ui.ts           按需公开的基础 UI 子入口
│  │     ├─ types/          字段定义、ref / 事件契约与内部实例类型
│  │     ├─ state/          字段注册、实例组装、祖先状态与 RHF 值控制
│  │     ├─ components/     递归布局、子表单界面、字段与错误包装
│  │     ├─ fields/         字段适配与只读格式化，日期字段按需加载
│  │     ├─ ui/             基础组件、日期选择界面与弹层容器上下文
│  │     ├─ shared/         JSON 快照、比较与诊断构造
│  │     └─ style/          库样式、构建桥接与 CSS 模块声明
│  │        ├─ index.css    样式统一入口
│  │        ├─ theme.css    Neutral 主题变量与 Tailwind 映射
│  │        ├─ ui.css       按需纳入的 shadcn 默认样式
│  │        ├─ renderer.css 根内归一化、字段与响应式布局
│  │        ├─ repeater.css 子表单布局与字段集成
│  │        ├─ entry.js     库构建的 JS / CSS 桥接入口
│  │        └─ css-module.ts 生成 CSS 公开子路径的空模块声明
│  ├─ designer/              受控结构与属性编辑、通用 UI
│  │  └─ src/
│  │     ├─ FormDesigner.tsx 公开组件与面板组合
│  │     ├─ index.ts        设计器、UI 与类型的公开导出
│  │     ├─ types/          受控 Schema 与实例注册契约
│  │     ├─ state/          字段目录、Schema 操作、校验与实例选中状态
│  │     ├─ components/     字段面板、结构画布、属性控件与 DesignerFrame
│  │     ├─ ui/             Tabs、Tooltip、Dialog
│  │     └─ style/          共享 CSS 聚合、新增 UI 样式、三栏布局与构建入口
│  └─ compat-v3/             可选 VForm 导入
└─ scripts/
   ├─ build-packages.mjs     清理产物、生成声明与四包 Vite 构建
   ├─ check-boundaries.mjs   依赖边界检查
   └─ check-docs.mjs         文档校验
```

每个库包都有自己的 `src/`、`package.json` 和 `tsconfig.json`，构建后生成各自的 `dist/`。这是一个 Bun workspace：同一仓库内管理一个示例应用和四个可独立消费的包，共用依赖安装和检查入口。

日期选择界面位于 `renderer/src/ui/date-picker.tsx`，接收 `Date / undefined`，负责弹层、日历和清空交互；`fields/date-field.tsx` 将其连接到表单字段协议，处理 `YYYY-MM-DD / null` 转换、字段属性、事件与无障碍关联。字段适配层保护鼠标点击的时序，让弹层或清空操作先完成，避免前一字段的失焦错误把按钮推离鼠标；UI 层只转发该事件。日期字段保留独立的懒加载入口。

`state/field-registry.ts` 检查渲染定义与声明式属性描述，以 `checkFieldDefinitions` 公开给设计器复用；字段名称、重名、默认值、默认属性和同步校验器的检查仍由 core 完成。`state/instance.ts` 组装已解析协议、值上下文和字段索引；`state/form-values.ts` 在业务路径与 RHF 内部安全名称间转换，按稳定行 ID 映射子表单字段；`state/repeater-values.ts` 处理行增删重排与默认值，`state/errors.ts` 使用节点 ID 和完整路径区分各行错误。只读文案位于 `fields/display-value.ts`，接收字段节点和值，不读取实例。`shared/` 只保留跨职责使用的 JSON 与诊断函数。`ui/root.tsx` 的 `UiRoot` 创建主题作用域与实例弹层容器，`ui/portal-container.ts` 传递容器上下文；`FormRenderer` 和 `DesignerFrame` 共同复用，主题样式统一由 `style/` 管理。

`renderer` 按功能命名，与 `designer` 对应；其 npm 包名为 `@formbraid/renderer`，表示面向 React 的渲染器。目录名用于仓库导航，宿主的导入路径由包内 `package.json` 的 `name` 与 `exports` 决定。

后续计划分别发布渲染器 `@formbraid/renderer`、设计器 `@formbraid/designer` 及共享的 `@formbraid/core`，兼容包按需提供。当前已验证核心、渲染器和设计器基础编辑的真实压缩包独立消费，发布前仍需完成设计器后续流程和兼容能力，并确认 npm 命名空间、许可和版本策略，见 [TODO 的发布准备](./TODO.md#8-p2--发布准备)。

## 核心协议

公开类型位于 `packages/core/src/types/`，按数据基础、显示配置、组件配置、节点、规则、协议接口和值处理接口拆分。运行时代码按职责放在 `schema/`、`values/`、`rules/` 与 `shared/`；包外统一从 `@formbraid/core` 导入，包内直接引用具体文件。

当前可调用 `parseSchema / importSchema / exportSchema / walkSchema`，接口、内置配置与边界见[原生协议 API](./docs/first-release.md#原生协议-api已实现)。以下示例只解析和导出协议：

```ts
import { parseSchema, exportSchema, walkSchema } from '@formbraid/core';

const result = parseSchema({
  format: 'formbraid',
  schemaVersion: '1.0.0',
  nodes: [{
    id: 'name_field', kind: 'field', component: 'text-input',
    binding: { path: ['name'] }, label: { text: '姓名' },
    validation: { required: true },
  }],
});

if (result.schema === null) {
  console.error(result.diagnostics);
} else {
  walkSchema(result.schema, (node, context) => console.log(node.id, context.path));
  const saved = exportSchema(result.schema);
  if (saved.json !== null) console.log(saved.json);
}
```

成功解析的 Schema 与输入隔离，扩展数据原样保留；非法版本、组件、容器层级、重复 ID、绑定冲突及联动声明返回可定位诊断。追加字段标识需通过本次调用的 `options.customFields` 显式声明；协议存取只检查声明，业务值交给下面的值处理入口。

## 值与基础校验

`createValueContext` 保存已解析协议和重置基线，当前填写值由调用方持有。以下示例可直接使用，无需 React：

```ts
import { createValueContext } from '@formbraid/core';

const result = createValueContext({
  format: 'formbraid',
  schemaVersion: '1.0.0',
  nodes: [{
    id: 'name_field', kind: 'field', component: 'text-input',
    binding: { path: ['name'] }, validation: { required: true },
  }],
});

if (result.context === null) {
  console.error(result.errors);
} else {
  const context = result.context;
  const initial = context.getInitialValues(); // { name: '' }
  const merged = context.mergeValues(initial, { name: '张三' });
  if (merged.values !== null) {
    const checked = context.validateValues(merged.values);
    if (checked.valid) console.log(checked.values); // { name: '张三' }
  }
  console.log(context.getInitialValues()); // 仍为 { name: '' }，可用于重置
}
```

初始化只补缺失键，保留显式空值；回填合并对象、替换数组，失败返回 `values: null`，不改输入或重置基线。回填检查基础类型与自定义值合法性，必填、长度、数值范围和邮箱 / URL 格式在 `validateValues` 时检查。所有返回值均为独立快照。

追加字段通过本次创建的 `options.fields` 提供默认值与同步校验。core 校验根据同一业务快照计算根字段联动，再结合祖先显隐与指定终端执行填写规则；隐藏字段继续检查类型和自定义合法性；完整签名与边界见[值与校验 API](./docs/first-release.md#值与校验-api已实现)。渲染器复用这些能力，将当前填写值统一保存在 React Hook Form 中。

## React 最小接入

包尚未发布到 npm，以下示例适用于工作区或本地压缩包消费。宿主已有 React 时，只需组件、Schema 和一次 CSS 导入：

```tsx
import { useRef } from 'react';
import { FormRenderer } from '@formbraid/renderer';
import type { FormRendererHandle } from '@formbraid/renderer';
import type { Schema } from '@formbraid/core';
import '@formbraid/renderer/styles.css';

const schema: Schema = {
  format: 'formbraid', schemaVersion: '1.0.0',
  nodes: [{
    id: 'name', kind: 'field', component: 'text-input',
    binding: { path: ['name'] }, label: { text: '姓名' },
    validation: { required: true },
  }],
};

export function Example() {
  const form = useRef<FormRendererHandle>(null);
  return <>
    <FormRenderer ref={form} schema={schema} />
    <button type="button" onClick={async () => {
      const result = await form.current?.validate();
      if (result?.valid) console.log(result.values);
    }}>校验并读取</button>
  </>;
}
```

`getValues()` 同步读取快照；`setValues(partialValues)` 同步返回 `{ok, errors}`；`validate()` 返回 Promise，失败 `values: null`；`reset()` 恢复初始基线。异步数据通过 `setValues` 回填。Schema、字段定义与 `initialValues` 仅在首次挂载读取，切换表单使用新的 React `key`；`mode / device / onValuesChange` 可随渲染更新。

`mode="readOnly"` 展示内置字段的文本值；`device="auto"` 默认按容器宽度 768px 切换，可在 Schema 中配置断点。追加字段通过 `fields` 注册，需遵守传入的只读与禁用状态。非法配置显示诊断且 ref 为 `null`。完整契约见[React 渲染接口](./docs/first-release.md#react-渲染接口已实现)。

布局直接声明在 Schema 的 `nodes / children` 中：`grid` 使用 24 列，`grid-column.props.span` 默认 24，移动端改为单列；`card` 提供分组标题与描述，`text / divider` 提供纯文本与分隔线。布局不增加业务值层级，祖先的隐藏、只读与禁用向下生效。字段注册与嵌套布局见[示例定义](./apps/demo/src/examples.tsx)，示例站的“布局与自适应”可在宽窄容器下操作同一份业务数据。

`repeater` 绑定对象数组，子节点字段路径相对于每一行；新增、删除和上下移动通过界面操作，PC 使用表格，H5 使用行卡片。默认创建一行，已有 `[]` 保持为空；`props.initialRowCount / maxRows / addLabel` 控制初始行数、上限和新增文案。新行独立复制字段默认值，回填数组整体替换且不补行内缺失字段。普通编辑和重排保留内部行 ID，显式回填数组及重置重建 ID；内部 ID 不进入业务值。叶子编辑事件包含当前数字行下标，行结构变化报告数组绑定路径。祖先只读隐藏行操作，禁用保留禁用按钮，合法回填仍可执行；详见示例站“子表单”。

根 `rules` 以根字段节点 ID 声明条件与目标，支持 `equals / notEquals / isEmpty`，控制 `visible / required / readOnly`。每次根据当前值从基础状态重算，未命中的可选分支或分支内省略的属性恢复基础值；祖先约束、终端范围及全表只读仍然生效。用户编辑、回填、重置和终端切换使用一致结果，隐藏不清值，状态变化不增加值事件。示例站“字段联动”演示城市说明显隐、提醒邮箱必填和编号只读。core 的 `evaluateRules(schema, values)` 返回以目标节点 ID 为键的独立状态覆盖 Map，供渲染与校验共用；输入前提与职责见[规则求值 API](./docs/first-release.md#规则求值-api已实现)。

### 独立消费与体积基线

验证于 2026-10-23，以下为设计器基础编辑接通后的最新基线：先构建库，在包目录执行 `bun pm pack`，将真实 tarball 离线安装到仓库外 React 工程。未发布的工作区依赖使用本地 tarball override 解析；没有工作区链接、源码 alias、Tailwind 或额外 CSS 模块声明。基础填报仅导入 renderer 与其 CSS；本轮同时验证受控 FormDesigner 的公开类型、生产交互、实例隔离及宽窄容器。

固定表单包含姓名、年龄、城市下拉和提醒开关；同一生产构建增加一个日期字段进行比较。Bun 1.4.3、Node.js 24.22.0、Vite 8.3.4，目标 ES2022，生产压缩；React / React DOM / Scheduler 单列。下表单位为十进制 kB，gzip 使用 Node zlib level 9，多个文件分别压缩后求和，不含 HTML、源码映射和开发服务资源。

| 资源 | minified kB | gzip kB | 加载时机 |
|---|---:|---:|---|
| 表单、core、运行依赖与最小宿主代码（含共享运行码） | 260.65 | 87.81 | 初始 |
| React / React DOM / Scheduler | 218.76 | 67.39 | 初始 |
| 基础表单 JS 合计 | 479.41 | 155.20 | 初始 |
| 库 CSS | 74.49 | 7.74 | 初始共享入口 |
| 日期 JS 增量 | 101.48 | 31.40 | 实际渲染日期字段时 |

浏览器请求确认，基础表单不加载日期块；加入日期字段后仅增加该 JS 块，CSS 共用入口。core / renderer 的独立安装为 42 个包，加入 designer 后为 44 个包（均含验证用 Vite / TypeScript 开发依赖）；renderer 仍有 6 项直接运行依赖，React / React DOM 为 peer。设计器复用已有 Base UI 与 Lucide，本阶段使用 Zustand 保存每个实例的选中状态和操作诊断；Schema 仍由宿主持有，dnd kit 尚未接入。`tw-animate-css` 仅作为工作区构建依赖，不要求宿主安装。日期依赖随包安装，运行代码按需加载；非日期内置字段、布局、子表单与联动求值当前静态接入。

对齐官方样式后的基线为基础 JS gzip 151.14 kB、CSS gzip 6.84 kB；布局阶段升至 151.92 / 7.39 kB，目录整理后为 151.93 / 7.39 kB。单层子表单阶段升至 154.49 / 7.74 kB，较上次分别增加约 2.56 / 0.35 kB，来自行数据映射、行操作、逐行错误 / 焦点处理、表格与卡片界面及样式。根字段联动阶段基础 JS gzip 为 154.94 kB，增加约 0.45 kB，来自共享规则求值、条件源订阅和有效状态合成。通用 UI 公开入口拆分后为 155.16 kB，增加约 0.22 kB；本轮共享属性描述校验补充重名与选项检查后为 155.20 kB。renderer CSS 字节未变。宿主与分块组织也可能带来少量差异。此处记录实际成本，不代表已达成最终体积预算；基础填报的模块图不包含设计器、兼容模块、拖拽或 Zustand。

## 设计器基础编辑

`FormDesigner` 接收受控 Schema，宿主接收修改结果后将新对象传回：

```tsx
import { useState } from 'react';
import type { Schema } from '@formbraid/core';
import { FormDesigner } from '@formbraid/designer';
import '@formbraid/designer/styles.css';

export function Editor() {
  const [schema, setSchema] = useState<Schema>({
    format: 'formbraid', schemaVersion: '1.0.0', nodes: [],
  });
  return <FormDesigner schema={schema} onSchemaChange={setSchema} />;
}
```

`schema` 接受未知输入并显示解析诊断；`onSchemaChange` 为必填函数，仅收到通过结构、绑定与默认值合法性检查的独立 Schema 快照。宿主未接收修改时，组件继续显示传入内容；外部更新须传入新对象。可选 `fields` 在实例首次挂载时检查并复制注册数据，更换注册需改变 React `key`；`className / style` 作用于根容器。每个实例仅在 Zustand 中保存选中 ID 与操作诊断，节点选中不触发 Schema 回调，填写值由独立 FormRenderer 管理。

左侧按基础、布局、子表单、扩展字段分组。选中容器时向内添加，选中叶子时添加同级，顶部按钮回到根级。新节点生成全局唯一 ID，以及当前根 / 子表单行作用域内无前缀冲突的业务键；不同作用域可复用业务键。栅格默认包含两列，栅格内只允许列，列仅可放在栅格内，子表单行内不能再放子表单。

右侧优先显示标签、分段业务路径、对应类型的默认值、必填和占位提示，低频属性放在“更多属性”。数字、JSON 与业务路径先编辑草稿，再点击“应用”；非法候选不会改变已有 Schema。路径按字面量分段编辑，点号不表示嵌套。自定义字段的 `properties` 已映射为 text / number / boolean / select 控件，静态选项保留 `0 / "0" / false / null` 的类型区别；也可编辑字段属性 JSON。节点 ID 只读，未修改的规则与扩展数据保留。

画布显示可选中的结构、栅格和子表单行模板，叶子复用隔离且不可填写的真实渲染器预览；隐藏、只读或禁用节点仍可选中编辑。它不模拟完整填写值与联动，最终效果交给完整 Schema 的 FormRenderer 验证。当前尚无拖拽、复制删除、撤销重做或设计器内的 JSON 保存恢复流程。

| 公开入口 | 当前内容 |
|---|---|
| `@formbraid/renderer/ui` | `UiRoot`、按钮、输入、多行、Checkbox / Switch、Select、Card、Separator；供跨包复用，不引入表单状态代码 |
| `@formbraid/designer` | `FormDesigner / FormDesignerProps`、`DesignerFrame`、Tabs / Tooltip / Dialog 及其组合部件 |
| `@formbraid/designer/styles.css` | 已包含 renderer 的共享样式，再加设计器 UI 与布局；混合使用时只需这一次 CSS 导入 |

`DesignerFrame` 接收 `toolbar / palette / children / inspector` 四个 React 内容槽，分别放置顶部、左栏、画布区和右栏；`labels` 可覆盖三个区域的默认名称。它提供 `UiRoot`、TooltipProvider 和面板排列，不保存 Schema、选中状态或历史。宽容器为三栏，窄容器按原 DOM 顺序改为单列，方便检查组件；这不表示已实现 H5 设计器。

Tabs 支持横向 / 纵向和 `default / line` 样式，沿用 Base UI 的默认手动激活方式，也可通过 `TabsList.activateOnFocus` 设置。Dialog 支持受控 / 非受控打开、焦点管理与嵌套，使用 `DialogTitle / DialogDescription` 提供可访问名称与说明。独立组合这些 UI 时用 `UiRoot` 包裹，Tooltip 另需 TooltipProvider；`DesignerFrame` 已提供这两层。它们的弹层留在相应实例内，样式统一放在包的 `style/`，主题值仅由 renderer 维护。

示例站“表单设计”模块按导航懒加载，从空 Schema 开始编辑；展开“查看生成结果与填写验证”可检查 Schema、填写并校验。宿主在 Schema 改变时通过 React key 重建填写实例，以应用新定义。“设计器 UI”仍保留独立组件示例，演示 Tabs、Tooltip 和真实 FormRenderer 预览弹窗；长表单预览先聚焦标题，校验失败后聚焦首个错误字段。

同一工具与压缩条件下，仅挂载受控 FormDesigner、使用上述固定四字段 Schema 的独立宿主，初始 JS 为 535.35 kB / gzip 171.86 kB（含 React 块），CSS 为 93.25 / 9.56 kB；相比基础填报，分别约增 gzip 16.67 / 1.82 kB。实际添加日期字段时另请求 91.57 / 28.24 kB 的日期块，部分弹层依赖已在初始编辑器中共享。此为当前基础编辑成本，完整设计器仍需随拖拽和历史等功能复测。单独消费 `renderer/ui` 的模块图无 core、RHF、日期或设计器代码。

## Vite 配置与构建流程

**示例站的配置文件是 [apps/demo/vite.config.ts](./apps/demo/vite.config.ts)。** 根目录执行 `bun run dev` 时，[根脚本](./package.json)先转发到 `@formbraid/demo`，再由[示例站脚本](./apps/demo/package.json)运行 `vite`，因此配置跟随应用放在 `apps/demo` 内。

原 VForm 项目的应用和库构建配置都位于根目录，分别是 `vite.config.js`、`vite-lib.config.js` 和 `vite-lib-render.config.js`。FormBraid 把示例应用与库分成不同工作区：示例站保留 Vite 配置文件，四个库的公共构建规则集中在 [scripts/build-packages.mjs](./scripts/build-packages.mjs)。

Vite 支持通过 JavaScript 调用 `build({...})` 传入配置。库构建脚本使用这种方式逐个构建四个包，并设置 `configFile: false`；入口、ESM 格式、CSS 输出与依赖外置规则都在脚本中指定。这样共享的构建规则只需维护一处，库构建也不会读取示例站的开发配置。

```mermaid
flowchart TB
    Dev["bun run dev"] --> DemoDev["demo: vite<br/>apps/demo/vite.config.ts"]
    DemoDev --> Source["开发 alias 读取<br/>packages/*/src 与 React 样式源码"]
    Build["bun run build"] --> Libraries["build:packages<br/>scripts/build-packages.mjs<br/>清理 dist → tsc -b --force → Vite"]
    Libraries --> PackageDist["packages/*/dist<br/>类型声明 / ESM / CSS"]
    PackageDist --> DemoBuild["build:demo<br/>tsc -b + vite build<br/>apps/demo/vite.config.ts"]
    DemoBuild --> SiteDist["apps/demo/dist<br/>可部署的静态示例站"]
    Preview["bun run preview"] --> DemoPreview["demo: vite preview"]
    DemoPreview -->|读取| SiteDist
```

仅示例站开发服务通过精确 alias 直接读取包源码，修改后由 Vite 热更新，无需先构建四个库。包的公开入口始终指向 `dist`；`bun run build` 先生成库产物，再由示例站消费它们，生产预览读取已构建的静态站点。

TypeScript CLI 负责类型检查与 `.d.ts` 声明生成，Vite 负责 JavaScript 和 CSS 构建。`build-packages.mjs` 先清空四个库的整个 `dist/`，再调用 `tsc -b --force` 生成声明，最后逐包执行 Vite 构建；强制生成避免增量缓存误判产物仍存在，完整清理同时移除迁移前的旧声明、旧目录和旧动态分块。日常 `bun run check` 继续使用增量类型检查。

渲染器与设计器的 `src/style/entry.js` 引入本包 `style/index.css` 并转发公开 JS 入口，公开类型从 `src/index.ts` 生成；`style/css-module.ts` 为 CSS 子路径生成不包含运行时导入的空模块声明。渲染器额外以 `src/ui.ts` 构建 `@formbraid/renderer/ui` 子入口，与主入口共享 UI 代码和弹层上下文。共享分块由构建生成，宿主只使用公开入口。两包的 `styles.css` 分别指向各自 `dist/style.css` 与 CSS 类型声明；设计器 CSS 构建时聚合渲染器样式，宿主无需配置 Tailwind 或补充类型声明。

| 要修改什么 | 对应配置 |
|---|---|
| 示例站端口、开发代理、开发 alias、React / Tailwind 插件 | [apps/demo/vite.config.ts](./apps/demo/vite.config.ts)；当前未配置代理 |
| 库的打包入口、ESM / CSS 产物、依赖外置规则 | [scripts/build-packages.mjs](./scripts/build-packages.mjs) |
| 工作区和统一开发、检查、构建命令 | [根 package.json](./package.json) |
| 共享类型检查选项与构建引用 | [tsconfig.base.json](./tsconfig.base.json)、[tsconfig.json](./tsconfig.json)；声明输出目录由各包 `tsconfig.json` 指定 |
| 某个包的依赖及宿主可导入的公开路径 | 各包 `package.json`，例如 [渲染器包配置](./packages/renderer/package.json) |

依赖边界由[检查脚本](./scripts/check-boundaries.mjs)约束：跨包导入使用公开入口，动态导入使用字符串字面量，禁止通过文件路径越过包边界。库源码使用的外部依赖须满足分层规则，并声明在 `dependencies / peerDependencies / optionalDependencies` 中。

技术栈图、包依赖架构与功能约定见[首版设计](./docs/first-release.md#3-技术与模块)，任务进度见 [TODO.md](./TODO.md)。新增内容更新对应章节，避免另外复制规范和阶段报告。
