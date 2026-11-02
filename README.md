# FormBraid · 织表

简洁而不简单的 React 表单设计器与渲染器。以极致轻量化为方向，让使用方在接入、使用和维护上尽量没有负担。具体取舍见[项目方向](./docs/first-release.md#0-项目方向与取舍)，支持范围见[首版设计](./docs/first-release.md)，开发顺序见 [TODO 计划](./TODO.md)。

当前 `core` 已实现原生协议、JSON 存取、默认值、回填合并、基础校验与根字段规则求值；`renderer` 已实现八种基础字段、实例注册、栅格与分组布局、静态展示、单层子表单、根字段显隐 / 必填 / 只读联动，以及 `getValues / setValues / validate / reset`。设计器预览可操作填写、只读、重置、行增删重排和 PC/H5 切换。`designer` 已导出受控的 `FormDesigner`，支持字段添加、结构画布、节点选中、属性编辑、拖拽排序、复制删除、撤销重做及自定义字段属性描述；demo 直接展示一个完整设计器，用同一张综合表单串联编辑、原生 JSON 保存恢复与预览填写，也可从空白开始。当前原生首版完成标准已通过第 7 阶段验收，发布准备仍待完成。设计器工具栏已提供原生 JSON 保存、文件下载、文本 / 文件加载及 PC/H5 预览填写与校验。VForm3 兼容暂缓，兼容包仍为占位，不纳入当前验收与发布前置条件。联动仅支持根作用域叶子字段，协议不接受行内 / 跨行联动及嵌套子表单。所有包为 private，npm 命名空间与开源许可待确认。

渲染器与设计器按需适配 shadcn/ui 的 Base UI 组件源码，沿用官方 Base Nova 的尺寸、圆角、间距及状态样式，默认配色为自定义「雾蓝（Mist Blue）」主题；只为 `formbraid` 样式隔离、实例内弹层和表单集成做必要调整。CSS 独立输出，无全局 Preflight。日期代码在实际渲染日期字段时加载。来源、固定版本与 MIT 许可见[渲染器声明](./packages/renderer/THIRD_PARTY_NOTICES)和[设计器声明](./packages/designer/THIRD_PARTY_NOTICES)，技术与样式约束见[首版设计](./docs/first-release.md#3-技术与模块)。

雾蓝主题以近中性的蓝灰背景搭配低饱和蓝色主按钮、选中控件和焦点边框，悬停使用浅蓝灰，错误保留红色。渲染器、设计器及实例内弹层共享同一组 `--formbraid-*` 变量，已包含浅色与 `.dark` 深色配色；这是项目自定义主题，并非 shadcn 官方预设。主题变量集中在 `packages/renderer/src/style/theme.css`。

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
│  │        ├─ theme.css    雾蓝主题变量与 Tailwind 映射
│  │        ├─ ui.css       按需纳入的 shadcn 默认样式
│  │        ├─ renderer.css 根内归一化、字段与响应式布局
│  │        ├─ repeater.css 子表单布局与字段集成
│  │        ├─ sizing.css   显式小 / 大尺寸表单控件
│  │        ├─ entry.js     库构建的 JS / CSS 桥接入口
│  │        └─ css-module.ts 生成 CSS 公开子路径的空模块声明
│  ├─ designer/              受控结构与属性编辑、通用 UI
│  │  └─ src/
│  │     ├─ FormDesigner.tsx 公开组件与面板组合
│  │     ├─ index.ts        设计器、UI 与类型的公开导出
│  │     ├─ types/          受控 Schema 与实例注册契约
│  │     ├─ state/          字段目录、Schema 结构操作、校验与实例历史快照
│  │     ├─ components/     字段面板、结构画布、属性控件与 DesignerFrame
│  │     ├─ drag/           拖拽编排、上下文、注册 hooks 与退出浮层
│  │     ├─ shared/         实例内节点操作入口与焦点查找
│  │     ├─ ui/             Tabs、Tooltip、Dialog 与内部 Dropdown Menu
│  │     └─ style/          共享 CSS 聚合、新增 UI 样式、三栏布局与构建入口
│  └─ compat-v3/             可选 VForm 导入
└─ scripts/
   ├─ build-packages.mjs     清理产物、生成声明与四包 Vite 构建
   ├─ check-boundaries.mjs   依赖边界检查
   └─ check-docs.mjs         文档校验
```

每个库包都有自己的 `src/`、`package.json` 和 `tsconfig.json`，构建后生成各自的 `dist/`。这是一个 Bun workspace：同一仓库内管理一个示例应用和四个可独立消费的包，共用依赖安装和检查入口。

设计器的 `state/` 保留结构、历史和几何规则；`drag/` 负责 dnd kit 注册与浏览器交互，注册 hooks 和退出浮层通过上下文通信，不反向依赖拖拽编排组件。`shared/node-focus.ts` 统一完整手柄与窄列菜单的焦点目标，属性单选与下拉共用值编码，保留 `undefined / null / 数字 / 字符串 / 布尔值` 的区别。

日期选择界面位于 `renderer/src/ui/date-picker.tsx`，接收 `Date / undefined`，负责弹层、日历和清空交互；`fields/date-field.tsx` 将其连接到表单字段协议，处理 `YYYY-MM-DD / null` 转换、字段属性、事件与无障碍关联。字段适配层保护鼠标点击的时序，让弹层或清空操作先完成，避免前一字段的失焦错误把按钮推离鼠标；UI 层只转发该事件。日期字段保留独立的懒加载入口。

`state/field-registry.ts` 检查渲染定义与声明式属性描述，以 `checkFieldDefinitions` 公开给设计器复用；字段名称、重名、默认值、默认属性和同步校验器的检查仍由 core 完成。`state/instance.ts` 组装已解析协议、值上下文和字段索引；`state/form-values.ts` 在业务路径与 RHF 内部安全名称间转换，按稳定行 ID 映射子表单字段；`state/repeater-values.ts` 处理行增删重排与默认值，`state/errors.ts` 使用节点 ID 和完整路径区分各行错误。只读文案位于 `fields/display-value.ts`，接收字段节点和值，不读取实例。`shared/` 只保留跨职责使用的 JSON 与诊断函数。`ui/root.tsx` 的 `UiRoot` 创建主题作用域与实例弹层容器，`ui/portal-container.ts` 传递容器上下文；`FormRenderer` 和 `DesignerFrame` 共同复用，主题样式统一由 `style/` 管理。

`renderer` 按功能命名，与 `designer` 对应；其 npm 包名为 `@formbraid/renderer`，表示面向 React 的渲染器。目录名用于仓库导航，宿主的导入路径由包内 `package.json` 的 `name` 与 `exports` 决定。

后续计划分别发布渲染器 `@formbraid/renderer`、设计器 `@formbraid/designer` 及共享的 `@formbraid/core`，兼容包按需提供。当前已验证核心、渲染器和设计器 JSON / 预览流程的真实压缩包独立消费，发布前仍需完成统一示例的首版验收，并确认 npm 命名空间、许可和版本策略；VForm3 兼容暂缓，见 [TODO 的发布准备](./TODO.md#8-p2--发布准备)。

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

布局直接声明在 Schema 的 `nodes / children` 中：`grid` 使用 24 列，`grid-column.props.span` 默认 24，移动端改为单列；`card` 提供分组标题与描述，`text / divider` 提供纯文本与分隔线。布局不增加业务值层级，祖先的隐藏、只读与禁用向下生效。字段注册与嵌套布局见[示例定义](./apps/demo/src/examples.tsx)，设计器的“预览”可切换 PC/H5，操作同一份业务数据。

`repeater` 绑定对象数组，子节点字段路径相对于每一行；新增、删除和上下移动通过界面操作，PC 使用表格，H5 使用行卡片。默认创建一行，已有 `[]` 保持为空；`props.initialRowCount / maxRows / addLabel` 控制初始行数、上限和新增文案。新行独立复制字段默认值，回填数组整体替换且不补行内缺失字段。普通编辑和重排保留内部行 ID，显式回填数组及重置重建 ID；内部 ID 不进入业务值。叶子编辑事件包含当前数字行下标，行结构变化报告数组绑定路径。祖先只读隐藏行操作，禁用保留禁用按钮，合法回填仍可执行；可在设计器预览的“商品明细”中操作。

根 `rules` 以根字段节点 ID 声明条件与目标，支持 `equals / notEquals / isEmpty`，控制 `visible / required / readOnly`。每次根据当前值从基础状态重算，未命中的可选分支或分支内省略的属性恢复基础值；祖先约束、终端范围及全表只读仍然生效。用户编辑、回填、重置和终端切换使用一致结果，隐藏不清值，状态变化不增加值事件。设计器综合示例演示城市说明显隐、提醒邮箱必填和编号只读。core 的 `evaluateRules(schema, values)` 返回以目标节点 ID 为键的独立状态覆盖 Map，供渲染与校验共用；输入前提与职责见[规则求值 API](./docs/first-release.md#规则求值-api已实现)。

### 首版综合示例与验收

运行 demo 后直接进入完整设计器，不再提供独立填写页、组件展示页或示例切换导航。页面按视口高度分配空间，顶部保留示例按钮，设计器占剩余高度；画布操作区和面板标题固定，组件目录、画布及属性正文分别内部滚动，上下留白计入滚动范围，首尾组件及选中操作条可完整显示。初始综合表单包含八种基础字段、两列布局、商品子表单、城市说明显隐、提醒邮箱必填、项目编号只读联动，以及根级和行内的 `demo:code` 自定义字段。该字段由同一份实例注册定义供设计器、预览和填写使用；“编号前缀”属性可在右侧修改，不需修改 core 或渲染器分支。

1. 在画布编辑组件，或点击“从空白开始”添加字段；“恢复综合示例”恢复示例定义。
2. 工具栏“预览”打开独立填写实例，支持 PC/H5、只读、校验取值及重置，关闭后丢弃预览值。
3. “保存 JSON”下载原生结构，“加载 JSON”接受文本或本地文件；扩展数据保留，错误版本或非法结构保留现有表单并报告诊断。加载可撤销重做。
4. 在预览中填写基础字段与自定义编号，操作商品明细和联动，校验后查看业务值；切换 PC/H5、只读或重置，验证真实填写效果。

JSON 保存 Schema 与默认值，当前填写值在预览中校验取得；关闭预览后丢弃填写值，再次打开使用当前设计结构。渲染器的回填、事件与快照契约见上方 React 接口说明。联动规则随示例和 JSON 保存，当前属性面板不提供规则编辑器。VForm3 导入暂缓。

嵌入业务应用时，宿主需为设计器提供确定高度；`FormDesigner` 默认填满该空间，也可通过已有 `style / className` 调整。flex / grid 布局中，承载设计器的可收缩区域需要 `min-height: 0`。例如：

```tsx
import { FormDesigner } from '@formbraid/designer';
import '@formbraid/designer/styles.css';

<div style={{ height: 640, minHeight: 0 }}>
  <FormDesigner schema={schema} onSchemaChange={setSchema} />
</div>
```

宽容器显示 `15rem / 剩余空间 / 20rem` 三栏。设计器自身容器宽度低于 `64rem` 时，改用“组件 / 画布 / 属性”工作区切换，默认显示画布；从组件区点击添加后可切回画布继续编辑。切换保留各区滚动位置和未生效草稿，隐藏区域不可聚焦。撤销、重做、复制、删除与 JSON / 预览操作集中于画布标题右侧，不再占据三栏上方的独立工具栏；原标题位置显示“画布 → 祖先 → 当前节点”的可点击路径，未选中时只显示“画布”，点击“画布”返回表单根级；移除独立路径及节点数量行，操作工具栏保留在右侧。长名称省略并保留完整标题，长路径在标题内横向滚动，当前节点始终可见。窄容器中操作组自动换行，仅在画布工作区显示。设计器不设置宿主页面的高度或全局滚动，弹层仍归属当前实例。

中央滚动工作区使用雾蓝主题的 muted 背景，内部表单使用 background，最大宽度为 `70rem`（1120px），居中且随可用空间收缩。限宽只影响编辑画布，不改变 Schema、渲染器或预览宽度，也不触发终端切换。工具栏分为编辑历史、选中组件操作、JSON 与预览三组，预览使用默认按钮样式，其余沿用现有样式。

表单属性使用“标签布局”和“字段外观”两个静态分区。属性栏短文本、数字、下拉及开关统一左标签右控件，共用标签列宽；业务路径、多行内容及 JSON 使用整行宽度；属性正文空间不足时同行设置改为上下排列，通用控件保留默认样式。标签宽度仅在配置为左侧标签时显示；组件按自身、表单、默认左侧的顺序解析位置。切换为上方只隐藏编辑入口，保留已保存宽度。输入旁显示 px 单位，合法输入即时生效；空值使用表单默认 100px 或继承的全表宽度，不再需要应用按钮。

2026-10-26 验收覆盖源码与生产示例、1280px / 390px、仓库外真实包宿主及无浏览器全局对象的 core；包括从空白设计到 JSON 恢复填写、扩展字段属性、键盘与焦点、标签与错误关联、弹层深色主题、值和事件快照隔离、非法回填、重置、扩展往返及未知版本拒绝。验证范围与结论见 [TODO 第 7 阶段](./TODO.md#7-p1--示例与首版验收appsdemo各包)。

### 独立消费与体积基线

验证于 2026-10-26，以下为第 7 阶段首版验收基线。先执行 `bun run build:packages`，分别在 core / renderer / designer 包目录执行 `bun pm pack --destination <临时目录>`，将真实 tarball 安装到仓库外 React 工程；未发布的 `@formbraid/core / renderer` 传递依赖通过宿主 `overrides` 指向对应本地 tarball。使用固定版本的 React / React DOM、Vite、TypeScript 与 React 类型，执行离线安装、严格类型检查（含 CSS 副作用导入）与生产构建，再用 HTTP 服务访问产物。无工作区链接、源码 alias、Tailwind、全局状态容器或额外 CSS 模块声明。基础填报只导入 renderer、其 CSS 和 Schema；设计器使用其独立组件与 CSS 入口。

三组固定入口为：独立声明的姓名、年龄、城市下拉和提醒开关四字段 Schema；同一填报入口点击“加入日期”后增加一个日期字段；使用相同四字段 Schema 的受控 FormDesigner。综合示例的业务数据和页面样式不计入固定基线。Bun 1.4.3、Node.js 24.22.0、Vite 8.3.4，目标 ES2022、生产压缩，无额外 React 构建插件；通过 `build.rolldownOptions.output.codeSplitting.groups` 将 React / React DOM / Scheduler 单列，浏览器请求与 manifest 确认初始 / 异步资源。下表单位为十进制 kB，gzip 使用 Node zlib level 9，各文件独立压缩后求和，不含 HTML、manifest、源码映射和开发服务资源。

| 资源 | minified kB | gzip kB | 加载时机 |
|---|---:|---:|---|
| 表单、core、运行依赖与最小宿主代码（含共享运行码） | 261.63 | 88.08 | 初始 |
| React / React DOM / Scheduler | 218.77 | 67.39 | 三组均初始加载，已包含在下方合计 |
| 基础表单 JS 合计 | 480.40 | 155.47 | 初始 |
| 填报库 CSS | 76.47 | 8.03 | 基础 / 日期入口共享 |
| 日期 JS 增量 | 101.57 | 31.46 | 实际渲染日期字段时 |
| 含日期填报 JS 合计 | 581.97 | 186.93 | 初始资源加日期异步块 |
| 设计器 JS 合计 | 655.43 | 209.05 | 四字段设计器初始 |
| 设计器库 CSS（已包含填报样式） | 103.38 | 10.81 | 设计器初始 |
| 设计器中的日期 JS 增量 | 88.60 | 27.14 | 添加日期字段后 |

基础填报不请求日期块；加入日期后仅增加日期 JS，CSS 共用。设计器相对基础填报初始 JS 增加约 175.04 / 53.57 kB（minified / gzip），CSS 增加约 26.90 / 2.78 kB，来自画布、属性编辑、JSON / 预览界面、历史和拖拽。设计器已静态使用部分日期弹层共用的 Base UI 模块，因此其日期异步块较小，不能把填报的完整日期增量再次相加。日期的 DayPicker / date-fns 模块仍留在异步块。

在本机平台实际安装 core / renderer 宿主为 42 个包，加入 designer 后为 49 个包（均含上述 Vite / TypeScript / React 类型开发依赖；不将锁文件中其他平台的可选条目算作本机安装包）。renderer 有 6 项直接运行依赖，React / React DOM 为 peer。设计器复用 Base UI 与 Lucide，Zustand 保存实例状态，Schema 由宿主持有；拖拽使用 `@dnd-kit/core@6.3.1`、`@dnd-kit/sortable@10.0.0` 和 `@dnd-kit/utilities@3.2.2`。`tw-animate-css` 仅为工作区构建依赖。日期依赖随包安装，代码按需加载；非日期内置字段、布局、子表单与联动当前静态接入。此次示例整合未增加运行依赖。

对齐官方样式后的基础 JS / CSS gzip 为 151.14 / 6.84 kB，单层子表单后为 154.49 / 7.74 kB，根字段联动后为 154.94 / 7.74 kB；全局外观阶段为 155.30 / 8.00 kB，设计器 JSON 与预览阶段为 155.24 / 8.03 kB。本轮为 155.47 / 8.03 kB，JS 约增 0.23 kB，来自宿主与共享运行码分块的测量差异，renderer 功能无新增，CSS 不变。宿主、分块和压缩条件会影响差值；这些数值是成本记录，最终体积预算与发布 peer 范围仍由第 8 阶段确认。基础填报模块图不包含设计器、拖拽、Zustand 或兼容代码。独立宿主通过生产填写、下拉、日期、键盘、样式隔离和移动端验证；另用同一批 tarball 复测综合设计、JSON 保存恢复、预览与填写全流程。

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

`schema` 接受未知输入并显示解析诊断；`onSchemaChange` 为必填函数，仅收到通过结构、绑定与默认值合法性检查的独立 Schema 快照。宿主未接收修改时，组件继续显示传入内容；外部更新须传入新对象。可选 `fields` 在实例首次挂载时检查并复制注册数据，更换注册需改变 React `key`；`className / style` 作用于根容器。每个实例在 Zustand 中保存选中 ID、操作诊断和历史快照，当前结构始终来自 props；节点选中不触发 Schema 回调，填写值由独立 FormRenderer 管理。

左侧按布局、表单、展示和扩展组件分区，各区同时展示两列带图标的组件按钮；没有注册字段时不显示扩展区。将按钮拖到中间画布，叶子节点的整个上半部用于插到前面，下半部用于插到后面，间隙也可命中；空画布提供整块放置区域。容器上、下边缘用于同级排序，内部向最深层容器插入；桌面栅格列改用左右边缘排序，窄屏纵向排列后使用上下边缘。新增位置由实际落点决定。也可点击添加：选中容器时向内添加，选中叶子时添加同级，顶部按钮回到根级。按钮保留可拖动状态，点击位置不合法时显示诊断。新节点生成全局唯一 ID，以及目标根 / 子表单行作用域内无前缀冲突的业务键；不同作用域可复用业务键。栅格默认包含两列，栅格内只允许列，列仅可放在栅格内，子表单行内不能再放子表单。

鼠标可从组件主体直接起拖，按相同落点规则排序，或在同一业务作用域内跨分组 / 栅格列移动；右下操作条保留独立手柄用于键盘和触屏拖动。主体上的触屏手势保留页面滚动，操作按钮和嵌套子节点不会冒泡拖走父组件。指针移动超过 6px 才开始拖动，图标与名称提示卡固定跟随鼠标右下方各 12px，不随源节点脱流而偏移。悬停时显示实时占位并让相邻节点以约 200ms 过渡让位，已有节点使用实测高度，面板新增使用 96px 占位；落点以 8px 滞后减少边界抖动。绑定字段不能在根级与子表单行、不同子表单之间移动，避免改变路径含义和初始行数据；展示节点可在合法容器间移动。不能移入自身或后代，含子表单的分组也不能移入行模板。面板新增与画布移动共享容器约束，悬停预览不生成真实 ID、不改 Schema 或历史，放下时检查并提交一次；无效容器内部不回退到祖先，离开画布清除落点。Escape 或放在无效区域会取消。独立落位浮层避免长画布放下时滚回源按钮；系统减少动态效果时禁用位移过渡和落位动画。键盘聚焦左侧组件按钮或节点手柄后，空格 / 回车开始，方向键遍历可用位置，空格 / 回车放下，Escape 取消。

顶部“复制”在原节点之后插入副本，重建整棵子树 ID，并在当前作用域分配不冲突的业务路径；共享路径前缀保持成组，复制完整子表单时保留其行内路径和初始行。行内复制同步复制各行中对应的显式初始值。副本作为联动目标时会获得映射后的规则，条件源也在副本中时改为新 ID，否则沿用原条件源；只复制条件源不会影响原目标。删除包含子节点，清理失效规则及对应初始行数据；撤销可完整恢复。

撤销重做覆盖结构和属性，每个实例最多保留 100 步。只有宿主回传候选 Schema 后才推进历史，忽略回调不产生假历史；延迟回传时不会覆盖用户后续的选择。不同内容的外部 Schema 替换会重置历史，JSON 序列化内容相同的新对象保留历史；新修改清空重做分支。选中、非法候选、未生效草稿及取消拖动不记历史。编辑器获得焦点时支持 Ctrl / Cmd + Z 撤销、Ctrl / Cmd + Shift + Z 或 Ctrl + Y 重做、Ctrl / Cmd + D 复制和 Delete 删除；输入控件保留自己的编辑快捷键。

右侧提供“组件属性 / 表单属性”页签，未选中节点时默认打开表单属性。表单属性统一设置标签位置、对齐、宽度、组件大小（小 / 默认 / 大）及字段间距（舒适 / 紧凑）；单节点明确配置的标签属性优先。内置属性栏不再重复显示“属性”标题，区域仍有无障碍名称，独立 DesignerFrame 的标题保持原样。选中上下文以图标、名称和类型同行显示，相同名称与类型只显示一次。常用属性直接展示，不再嵌套“基础信息 / 组件配置”；字段显示标签、业务路径、类型化默认值、必填及专属参数，帮助说明独立展开，已有内容时默认展开。栅格 / 栅格列直接显示间距 / 跨度，分组显示标题与说明，子表单显示标题、路径、必填及行参数，展示组件显示文本或分隔文案。低频设置集中于默认折叠的“更多设置”，标题与正文左右边界对齐，属性正文仅纵向滚动；内部使用标签布局、显示与交互、校验规则及高级配置的静态小标题。仅字段提供标签布局；布局和展示组件的设计名称位于高级配置，不提供无效的帮助说明入口；展示节点不提供只读 / 禁用，布局容器仍保留向下约束状态。隐藏入口不删除已有 Schema 数据。标签布局的“继承表单”和格式校验的“不限制”仍删除对应覆盖值。节点 ID、默认值 JSON、字段属性 JSON 和恢复组件默认值位于高级配置。折叠和页签切换保留挂载、草稿及展开状态；同节点历史和外部更新刷新输入控件，切换节点恢复默认展开状态。属性区不再提供“应用”按钮：文本、完整合法的数字 / JSON、完整业务路径输入后即时更新。未完成的数字（如 `-`、`1.`、`1e`）、JSON 和空路径段保留为局部草稿，不改变已有 Schema，离开输入框时提示错误；结构或值校验失败也保留原配置。添加空路径段时不发送修改，填写完整或移除路径段后自动校验更新。宿主回传本次修改时保留输入原文、JSON 格式与光标位置；中文组合输入完成后再提交。路径按字面量分段编辑，点号不表示嵌套。自定义字段的 `properties` 已映射为 text / number / boolean / select 控件，静态选项保留 `0 / "0" / false` 的类型区别，`null` 仅表示单选 / 下拉的空选择；也可编辑字段属性 JSON。节点 ID 只读，未修改的规则与扩展数据保留。

画布只显示字段的真实标签，去除额外的组件标题行及常驻外框；悬停只显示边框；选中后保留同一真实标签、必填提示和子表单标题，右下角横向提供拖动手柄、选父级、上移、下移、复制和删除，不再用额外标识替换标签。操作条采用 50% 不透明度的主题背景、轻微背景模糊、细边框与轻阴影，图标使用前景色；悬停或键盘进入操作条时背景转为实底，避免底层文字干扰，操作条绝对定位在节点右下框外，与边框保持 4px 间隙，选中前后节点尺寸和邻居位置不变。字段和展示节点固定保留 8px 内边距，结构性的栅格 / 栅格列 / 分组复用内部留白，不逐层叠加。设计器纵向节点间距为配置的字段间距加 8px，容器末尾保留操作条空间；舒适 / 紧凑设置仍有区别。窄列放不下整排按钮时收纳为“更多操作”，菜单保留完整操作和拖动入口，挂载到当前实例的弹层容器，避免被 Card 裁切。首尾移动按钮按位置禁用，操作复用同一受控校验与历史。键盘可聚焦组件选中，按回车或空格进入右下手柄或更多入口，再通过手柄、菜单或按钮操作；结构修改及宽度模式切换后恢复到可见入口。分组复用与填写端相同的 Card，栅格保留真实 span 和横向 gap，编辑画布的纵向间距至少容纳操作条；真实填写间距在预览中查看。子表单仍展示可编辑的行模板。叶子复用隔离且不可填写的真实渲染器预览；全局设置变化会重建预览，整个画布按编辑器宽窄统一切换终端，窄栅格列不会各自误切移动端。隐藏、只读或禁用节点仍可选中编辑。它不模拟完整填写值与联动，最终效果交给完整 Schema 的 FormRenderer 验证。工具栏“保存 JSON”提供打开窗口时的只读 Schema 快照及文件下载；“加载 JSON”接受粘贴文本或本地文件，完整检查结构、注册和默认值，通过后才向宿主发送候选。失败保留当前表单并显示路径诊断；实际加载以宿主回传为准，接受后替换算一步历史，可撤销重做，并丢弃未生效的属性草稿。原生往返保留规则、metadata 和 extensions，不保存当前填写值，也不转换旧 VForm JSON。

“预览”使用打开窗口时的完整 Schema 和本实例字段注册创建独立 FormRenderer，提供 PC/H5、填写 / 只读切换、校验取值和重置。终端与只读切换保留预览填写值；关闭后丢弃，重新打开恢复默认值。预览操作不产生设计器历史，弹层沿用当前实例主题与容器。

全局外观保存在 Schema 中，设计器和填写端共同消费。例如：

```tsx
const settings = {
  label: { position: 'start', align: 'end', width: 100 },
  size: 'lg',
  density: 'comfortable',
} satisfies NonNullable<Schema['settings']>;
```

`size` 可选 `sm / default / lg`，默认沿用现有控件尺寸；单行文本、数字、选择和日期的三档高度为 28 / 32 / 36px，多行文本按字号和内边距调整。单选、多选、开关及子表单新增按钮同步适配；尺寸样式仅作用于表单控件，不改变编辑器工具栏与属性输入。`density` 独立控制字段间距。画布与填写端共用间距定义：默认舒适为 1.5rem（默认字号下 24px）、紧凑为 1rem（16px）；根级、分组、栅格列和子表单内的字段列表保持一致。栅格默认 16px，显式 `gap`（包括 0）优先，移动端堆叠继续保持该间距；Card 内边距沿用官方默认值。表单的标签位置 / 对齐、尺寸 / 间距，以及组件的标签位置 / 对齐、格式校验 / 选项排列使用横向可换行单选组；节点属性保留“使用默认配置”来移除覆盖值。业务默认值和自定义字段声明的下拉控件仍使用 Select。追加字段从 `FieldRenderProps.size` 读取全局尺寸，自有控件需主动映射；使用库输入样式时可设置 `data-form-size={field.size}`。表单属性修改经过完整 Schema 校验，支持撤销重做及受控宿主忽略、延迟回传。

| 公开入口 | 当前内容 |
|---|---|
| `@formbraid/renderer/ui` | `UiRoot`、按钮、输入、多行、Checkbox / RadioGroup / RadioItem / Switch、Select、Card、Separator；供跨包复用，不引入表单状态代码 |
| `@formbraid/designer` | `FormDesigner / FormDesignerProps`、`DesignerFrame`、Tabs / Tooltip / Dialog 及其组合部件 |
| `@formbraid/designer/styles.css` | 已包含 renderer 的共享样式，再加设计器 UI 与布局；混合使用时只需这一次 CSS 导入 |

`DesignerFrame` 接收 `toolbar / palette / children / inspector` 四个 React 内容槽，分别放置顶部、左栏、画布区和右栏；`labels` 可覆盖三个区域的默认名称。它提供 `UiRoot`、TooltipProvider 和面板排列，不保存 Schema、选中状态或历史。宽容器为三栏，窄容器按原 DOM 顺序改为单列，方便检查组件；这不表示已实现 H5 设计器。

Tabs 支持横向 / 纵向和 `default / line` 样式，沿用 Base UI 的默认手动激活方式，也可通过 `TabsList.activateOnFocus` 设置。Dialog 支持受控 / 非受控打开、焦点管理与嵌套，使用 `DialogTitle / DialogDescription` 提供可访问名称与说明。独立组合这些 UI 时用 `UiRoot` 包裹，Tooltip 另需 TooltipProvider；`DesignerFrame` 已提供这两层。它们的弹层留在相应实例内，样式统一放在包的 `style/`，主题值仅由 renderer 维护。

demo 直接挂载受控 FormDesigner，默认提供综合 Schema，也可从空白开始。已移除独立组件展示、其他示例入口、页面介绍和额外的填写 / JSON 调试区；填写校验统一在设计器“预览”中完成，JSON 查看与恢复使用工具栏的保存 / 加载窗口。

同一工具和压缩条件下，仅挂载受控 FormDesigner、使用上述固定四字段 Schema 的独立宿主，初始 JS 为 655.13 kB / gzip 208.90 kB（含 React 块），CSS 为 103.38 / 10.81 kB；相比本轮基础填报，分别增加 gzip 53.66 / 2.78 kB。JS 包含 JSON 窗口、文件存取、预览及既有属性、拖拽和历史功能；复用已有依赖，独立安装仍为 49 个包。实际添加日期字段时另请求 88.60 / 27.14 kB 的日期块，部分弹层依赖已在初始编辑器中共享。JSON 和预览使用现有 Dialog，关闭时不挂载表单实例；基础填报与编辑器均已通过浏览器请求确认日期按需加载。

上次画布与全局外观阶段为初始 JS 611.18 / 196.42 kB、CSS 98.84 / 10.36 kB；本轮较该记录增加约 gzip 12.48 kB JS / 0.45 kB CSS，包含 JSON / 预览流程、其间已完成的菜单与样式调整，以及宿主和分块差异，不把全部差值归于单一功能。更早两列面板阶段为 JS 589.88 / 189.91 kB、CSS 96.07 / 9.96 kB；拖拽体验阶段为 JS 600.41 / 193.13 kB、CSS 96.26 / 9.96 kB。当前记录是实际成本，最终体积预算待发布准备确认。单独消费 `renderer/ui` 的模块图无 core、RHF、日期或设计器代码。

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
