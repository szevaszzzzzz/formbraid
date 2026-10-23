import { useRef, useState } from 'react';
import type { Schema } from '@formbraid/core';
import { FormDesigner } from '@formbraid/designer';
import { FormRenderer } from '@formbraid/renderer';
import type { FormRendererHandle } from '@formbraid/renderer';
import { Button } from '@formbraid/renderer/ui';
import { codeField } from './examples';

const initial: Schema = { format: 'formbraid', schemaVersion: '1.0.0', settings: { label: { position: 'top' } }, nodes: [] };
const fields = [codeField];

export default function DesignerExample() {
  const [schema, setSchema] = useState(initial);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<unknown>(null);
  const renderer = useRef<FormRendererHandle>(null);
  return <div className="demo-designer-example">
    <p className="demo-ui-note">从左侧添加组件，点击画布节点修改属性。选中容器后向内添加，选中叶子后添加同级节点。当前支持结构与属性编辑，拖拽和编辑历史待实现。</p>
    <FormDesigner schema={schema} fields={fields} onSchemaChange={next => { setSchema(next); setRevision(value => value + 1); setResult(null); }} />
    <details className="demo-designer-preview"><summary>查看生成结果与填写验证</summary>
      <div className="demo-layout"><section className="demo-form-panel" aria-label="设计结果填写">
        <FormRenderer key={revision} ref={renderer} schema={schema} fields={fields} />
        <div className="demo-actions" onMouseDown={event => event.preventDefault()}><Button onClick={async () => setResult(await renderer.current?.validate())}>校验设计结果</Button></div>
        <pre className="demo-output" aria-label="设计结果校验">{JSON.stringify(result, null, 2)}</pre>
      </section><pre className="demo-output" aria-label="当前设计 Schema">{JSON.stringify(schema, null, 2)}</pre></div>
    </details>
  </div>;
}
