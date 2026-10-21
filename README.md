# FormBraid · 织表

简洁而不简单的 React 表单设计器与渲染器。以极致轻量化为方向，让使用方在接入、使用和维护上尽量没有负担。具体取舍见[项目方向](./docs/first-release.md#0-项目方向与取舍)，支持范围见[首版设计](./docs/first-release.md)，开发顺序见 [TODO 计划](./TODO.md)。

当前已建立 Bun 工作区、四个包入口、类型检查、ESM / CSS 构建与示例入口；`core` 已实现原生协议类型、结构解析、遍历及 JSON 导入导出。值管理、填写校验、表单设计、渲染和 VForm 导入尚未实现；其余包仍只导出连通性占位 `PACKAGE_NAME`。所有包为 private，npm 命名空间与开源许可待确认。

后续渲染器与设计器的通用 UI 组件采用 shadcn/ui（Base UI 版本），按需纳入 TypeScript / TSX 源码；当前尚未接入组件源码。技术选型与样式约束见[首版设计](./docs/first-release.md#3-技术与模块)。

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
│  ├─ renderer/              React 渲染器、字段与样式
│  ├─ designer/              可视化设计器
│  └─ compat-v3/             可选 VForm 导入
└─ scripts/
   ├─ build-packages.mjs     四个库包的 Vite 构建配置与执行
   ├─ check-boundaries.mjs   依赖边界检查
   └─ check-docs.mjs         文档校验
```

每个库包都有自己的 `src/`、`package.json` 和 `tsconfig.json`，构建后生成各自的 `dist/`。这是一个 Bun workspace：同一仓库内管理一个示例应用和四个可独立消费的包，共用依赖安装和检查入口。

`renderer` 按功能命名，与 `designer` 对应；其 npm 包名为 `@formbraid/renderer`，表示面向 React 的渲染器。目录名用于仓库导航，宿主的导入路径由包内 `package.json` 的 `name` 与 `exports` 决定。

后续计划分别发布渲染器 `@formbraid/renderer`、设计器 `@formbraid/designer` 及共享的 `@formbraid/core`，兼容包按需提供。当前已验证工程骨架的打包消费并实现核心协议，发布前仍需完成表单功能、设计器的样式与独立消费验证，并确认 npm 命名空间、许可和版本策略，见 [TODO 的发布准备](./TODO.md#8-p2--发布准备)。

## 核心协议

协议类型位于 `packages/core/src/types/`，按数据基础、显示配置、组件配置、节点、规则和协议接口拆分。类型与运行函数统一从 `@formbraid/core` 导入；包内直接引用对应的类型文件。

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

成功解析的 Schema 与输入隔离，扩展数据原样保留；非法版本、组件、容器层级、重复 ID、绑定冲突及联动声明返回可定位诊断。追加字段标识需通过本次调用的 `options.customFields` 显式声明；这些入口尚不提供填写、默认值补全或联动执行能力。

## Vite 配置与构建流程

**示例站的配置文件是 [apps/demo/vite.config.ts](./apps/demo/vite.config.ts)。** 根目录执行 `bun run dev` 时，[根脚本](./package.json)先转发到 `@formbraid/demo`，再由[示例站脚本](./apps/demo/package.json)运行 `vite`，因此配置跟随应用放在 `apps/demo` 内。

原 VForm 项目的应用和库构建配置都位于根目录，分别是 `vite.config.js`、`vite-lib.config.js` 和 `vite-lib-render.config.js`。FormBraid 把示例应用与库分成不同工作区：示例站保留 Vite 配置文件，四个库的公共构建规则集中在 [scripts/build-packages.mjs](./scripts/build-packages.mjs)。

Vite 支持通过 JavaScript 调用 `build({...})` 传入配置。库构建脚本使用这种方式逐个构建四个包，并设置 `configFile: false`；入口、ESM 格式、CSS 输出与依赖外置规则都在脚本中指定。这样共享的构建规则只需维护一处，库构建也不会读取示例站的开发配置。

```mermaid
flowchart TB
    Dev["bun run dev"] --> DemoDev["demo: vite<br/>apps/demo/vite.config.ts"]
    DemoDev --> Source["开发 alias 读取<br/>packages/*/src 与 React 样式源码"]
    Build["bun run build"] --> Libraries["build:packages<br/>tsc -b + scripts/build-packages.mjs"]
    Libraries --> PackageDist["packages/*/dist<br/>类型声明 / ESM / CSS"]
    PackageDist --> DemoBuild["build:demo<br/>tsc -b + vite build<br/>apps/demo/vite.config.ts"]
    DemoBuild --> SiteDist["apps/demo/dist<br/>可部署的静态示例站"]
    Preview["bun run preview"] --> DemoPreview["demo: vite preview"]
    DemoPreview -->|读取| SiteDist
```

仅示例站开发服务通过精确 alias 直接读取包源码，修改后由 Vite 热更新，无需先构建四个库。包的公开入口始终指向 `dist`；`bun run build` 先生成库产物，再由示例站消费它们，生产预览读取已构建的静态站点。

TypeScript CLI 负责类型检查与 `.d.ts` 声明生成，Vite 负责 JavaScript 和 CSS 构建。渲染器由 `src/style-entry.js` 引入样式参与 Vite 构建，公开类型从 `src/index.ts` 生成；宿主引入 `@formbraid/renderer/styles.css`，无需配置 Tailwind。

| 要修改什么 | 对应配置 |
|---|---|
| 示例站端口、开发代理、开发 alias、React / Tailwind 插件 | [apps/demo/vite.config.ts](./apps/demo/vite.config.ts)；当前未配置代理 |
| 库的打包入口、ESM / CSS 产物、依赖外置规则 | [scripts/build-packages.mjs](./scripts/build-packages.mjs) |
| 工作区和统一开发、检查、构建命令 | [根 package.json](./package.json) |
| 共享类型检查选项与构建引用 | [tsconfig.base.json](./tsconfig.base.json)、[tsconfig.json](./tsconfig.json)；声明输出目录由各包 `tsconfig.json` 指定 |
| 某个包的依赖及宿主可导入的公开路径 | 各包 `package.json`，例如 [渲染器包配置](./packages/renderer/package.json) |

依赖边界由[检查脚本](./scripts/check-boundaries.mjs)约束：跨包导入使用公开入口，动态导入使用字符串字面量，禁止通过文件路径越过包边界。库源码使用的外部依赖须满足分层规则，并声明在 `dependencies / peerDependencies / optionalDependencies` 中。

技术栈图、包依赖架构与功能约定见[首版设计](./docs/first-release.md#3-技术与模块)，任务进度见 [TODO.md](./TODO.md)。新增内容更新对应章节，避免另外复制规范和阶段报告。
