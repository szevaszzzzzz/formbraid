import { useState } from 'react';
import { Button } from '@base-ui/react/button';
import { PACKAGE_NAME as core } from '@formbraid/core';
import { PACKAGE_NAME as renderer } from '@formbraid/renderer';
import { PACKAGE_NAME as designer } from '@formbraid/designer';
import { PACKAGE_NAME as compatibility } from '@formbraid/compat-v3';

const modules = [
  [core, '协议与基础校验'],
  [renderer, 'React 渲染与字段接入'],
  [designer, '可视化设计'],
  [compatibility, '可选的 VForm 导入'],
] as const;

export function App() {
  const [expanded, setExpanded] = useState(false);
  return (
    <main className="formbraid formbraid-app">
      <header>
        <p className="eyebrow">织表 · React 表单组件库</p>
        <h1>FormBraid</h1>
        <p className="intro">将字段与规则编织成表单。</p>
      </header>
      <section aria-labelledby="workspace-title">
        <div className="section-heading">
          <h2 id="workspace-title">工程已初始化</h2>
          <span className="status">基础环境就绪</span>
        </div>
        <p>工作区、构建入口和设计文档已准备好。表单设计与填报功能将在后续实现。</p>
        <ul className="module-list formbraid:grid formbraid:gap-3 formbraid:sm:grid-cols-2">
          {modules.map(([name, description]) => (
            <li key={name}>
              <code>{name}</code>
              <span>{description}</span>
            </li>
          ))}
        </ul>
        <Button className="scope-button" aria-expanded={expanded} aria-controls="scope" onClick={() => setExpanded(!expanded)}>
          {expanded ? '收起初始化范围' : '查看初始化范围'}
        </Button>
        {expanded && (
          <div id="scope" className="scope">
            <p>当前提供 Bun 工作区、React / Base UI 示例入口、类型检查、ESM 构建与文档索引。</p>
            <p>尚未提供 FormDesigner、FormRenderer 或 VForm 转换实现。</p>
          </div>
        )}
      </section>
      <footer>从 <code>README.md</code> 开始阅读，首版规范见 <code>docs/first-release.md</code>。</footer>
    </main>
  );
}
