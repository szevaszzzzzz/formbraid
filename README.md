# FormBraid · 织表

> **简洁，但不简陋的表单设计器 + 渲染器。**

[![npm beta](https://img.shields.io/npm/v/myformbraid/beta?label=npm%20beta&logo=npm&logoColor=white&color=3b82f6)](https://www.npmjs.com/package/myformbraid)
[![MIT](https://img.shields.io/badge/license-MIT-10b981.svg)](./LICENSE)
[![React 19](https://img.shields.io/badge/React-19-149eca.svg?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178c6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

一套干净的原生 JSON Schema，同时驱动设计画布、实时预览、PC / H5 填报和前后端一致校验。轻量、可控、不污染宿主样式，也不绑死你的后端。

> [!NOTE]
> 当前版本：`0.1.0-beta.1`，仅支持 React 19（ESM）。

## 为什么用它

> 轻，不是功能少。

- **纯受控组件 + 可读 Schema**：保存、提交、权限都归宿主，接入方式和普通 React 组件一样。
- **按需引入**：只做填报时，不会带上设计器、拖拽和 Zustand；日期选择器也是用到了才加载。`@myformbraid/core` 零外部依赖。
- **样式不越界**：内置浅色 / 深色「雾蓝」主题，CSS 都包在 `.formbraid` 作用域里，没有全局 Preflight，不用配 Tailwind，弹窗也只挂在当前组件内部。
- **闭环完整**：8 种基础字段、24 列响应式栅格、分组卡片、单层子表单、显隐 / 必填 / 只读联动、自定义字段，`getValues` / `setValues` / `validate` / `reset` 一套接口走到底。
- **设计器顺手**：三栏工作台、拖拽排序、属性即改即得、选项可视化编辑、JSON 导入导出、联动规则可视化编辑、800ms 合并的撤销重做、PC / H5 实时预览。

## 快速开始

```sh
# 一次装全：设计器 + 渲染器 + 核心协议
npm install myformbraid@beta

# 只做填报
npm install @myformbraid/core@beta @myformbraid/renderer@beta

# 只用协议和校验（Node / Edge 也能跑）
npm install @myformbraid/core@beta
```

**设计器：**

```tsx
import { useState } from 'react';
import { FormDesigner, type Schema } from 'myformbraid';
import 'myformbraid/styles.css';

const initialSchema: Schema = {
  format: 'formbraid',
  schemaVersion: '1.0.0',
  settings: { label: { position: 'top' } },
  nodes: [],
};

export function DesignerPage() {
  const [schema, setSchema] = useState<Schema>(initialSchema);
  return (
    <div style={{ height: 680, minHeight: 0 }}>
      <FormDesigner schema={schema} onSchemaChange={setSchema} />
    </div>
  );
}
```

**渲染填报：**

```tsx
import { useRef } from 'react';
import { FormRenderer, type FormRendererHandle } from 'myformbraid/renderer';
import 'myformbraid/renderer.css';

export function FillPage({ schema }: { schema: Schema }) {
  const formRef = useRef<FormRendererHandle>(null);

  const handleSubmit = async () => {
    const result = await formRef.current?.validate();
    if (result?.valid) console.log('提交值：', result.values);
  };

  return (
    <>
      <FormRenderer ref={formRef} schema={schema} initialValues={{ name: '' }} />
      <button type="button" onClick={handleSubmit}>校验并提交</button>
    </>
  );
}
```

**服务端校验：**

```ts
import { parseSchema, createValueContext } from 'myformbraid/core';

const parsed = parseSchema(rawSchema);
const { context } = createValueContext(parsed.schema!);
const checked = context.validateValues(values); // 前后端同一套规则
```

## 核心能力

- **字段**：文本、长文本、数字、单选、多选、下拉、开关、日期（8 种）
- **布局**：24 列栅格、分组卡片、纯文本、分隔线
- **子表单**：单层 `repeater`，PC 是表格、H5 是卡片，支持新增、删除、排序、行数上限
- **联动**：根字段 `rules`，支持 `equals` / `notEquals` / `isEmpty`，实时改显隐、必填、只读，隐藏字段会保值
- **自定义字段**：按实例注册 `namespace:name`，自动复用标签、校验、只读状态，设计器里也能配
- **主题**：`className="dark"` 开深色；想改颜色，直接覆盖 `.formbraid` 下的 CSS 变量

> **设计器快捷键**：<kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>Z</kbd> 撤销、<kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> 重做、<kbd>Ctrl</kbd>/<kbd>Cmd</kbd>+<kbd>D</kbd> 复制、<kbd>Delete</kbd> 删除。

## 体积

实测 tarball 安装 + 生产构建，四字段表单：

| 场景 | JS gzip |
|---|---:|
| 基础填报（含 React） | `155.47 kB` |
| + 日期选择器 | `186.93 kB` |
| 设计器 | `209.05 kB` |

单包：`@myformbraid/core` `10.68 kB` gzip，零依赖；`@myformbraid/renderer` `12.31 kB` gzip；`@myformbraid/designer` `35.67 kB` gzip。

## 本地跑起来

```sh
git clone https://github.com/szevaszzzzzz/formbraid.git
cd formbraid
bun install
bun run dev
# 打开 http://127.0.0.1:5173
```

常用命令：`bun run dev` 启动 demo，`bun run check` 做类型 + 边界检查，`bun run build` 构建全部包和示例站。

---

详细协议见 [docs/first-release.md](./docs/first-release.md)，演进计划见 [TODO.md](./TODO.md)。有问题直接提 [GitHub Issue](https://github.com/szevaszzzzzz/formbraid/issues)。
