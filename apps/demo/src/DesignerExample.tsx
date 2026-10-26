import { useRef, useState } from 'react';
import type { Schema } from '@formbraid/core';
import { FormDesigner } from '@formbraid/designer';
import { FormRenderer } from '@formbraid/renderer';
import type { FormRendererHandle, ValuesChange } from '@formbraid/renderer';
import { Button, RadioGroup, RadioItem } from '@formbraid/renderer/ui';
import { acceptanceSchema, acceptanceValues, codeField } from './examples';

const blank: Schema = { format: 'formbraid', schemaVersion: '1.0.0', settings: { label: { position: 'top' } }, nodes: [] };
const fields = [codeField];

function FillingExample({ schema }: { schema: Schema }) {
  const renderer = useRef<FormRendererHandle>(null);
  const [device, setDevice] = useState<'auto' | 'desktop' | 'mobile'>('auto');
  const [readOnly, setReadOnly] = useState(false);
  const [result, setResult] = useState<unknown>(null);
  const [event, setEvent] = useState<ValuesChange | null>(null);
  return <section className="demo-form-panel" aria-label="设计结果填写">
    <div className="section-heading"><h2>填写设计结果</h2>
      <Button variant="outline" aria-pressed={readOnly} onClick={() => setReadOnly(value => !value)}>{readOnly ? '切换为填写' : '切换为只读'}</Button>
    </div>
    <p className="demo-ui-note">编辑或加载 Schema 后，此处重建填写实例；终端与只读切换保留当前值。回填示例数据对应初始综合表单，结构修改后以实际诊断为准。</p>
    <RadioGroup className="demo-tabs" aria-label="填写终端" value={device} onValueChange={value => {
      if (value === 'auto' || value === 'desktop' || value === 'mobile') { setDevice(value); setResult(null); }
    }}>
      <label className="demo-ui-choice"><RadioItem value="auto" />自适应</label>
      <label className="demo-ui-choice"><RadioItem value="desktop" />PC</label>
      <label className="demo-ui-choice"><RadioItem value="mobile" />H5</label>
    </RadioGroup>
    <FormRenderer ref={renderer} schema={schema} fields={fields} device={device} mode={readOnly ? 'readOnly' : 'edit'} onValuesChange={change => { setEvent(change); setResult(null); }} />
    <div className="demo-actions" onMouseDown={event => event.preventDefault()}>
      <Button onClick={async () => setResult(await renderer.current?.validate())}>校验设计结果</Button>
      <Button variant="outline" onClick={() => setResult({ values: renderer.current?.getValues() })}>读取设计结果</Button>
      <Button variant="outline" onClick={() => {
        const applied = renderer.current?.setValues(acceptanceValues);
        setResult({ ...applied, values: renderer.current?.getValues() });
      }}>回填综合示例</Button>
      <Button variant="outline" onClick={() => { renderer.current?.reset(); setResult({ values: renderer.current?.getValues() }); }}>重置填写</Button>
      <Button variant="outline" onClick={() => {
        const applied = renderer.current?.setValues({ profile: { name: '不应写入' }, age: '错误类型' });
        setResult({ ...applied, values: renderer.current?.getValues() });
      }}>尝试非法回填</Button>
    </div>
    <pre className="demo-output" tabIndex={0} aria-label="设计结果校验">{JSON.stringify(result, null, 2)}</pre>
    <div className="demo-event"><h3>最近一次值变更</h3>
      <pre className="demo-output" tabIndex={0} aria-label="设计结果值变更">{JSON.stringify(event, null, 2)}</pre>
    </div>
  </section>;
}

export default function DesignerExample() {
  const [schema, setSchema] = useState(acceptanceSchema);
  const [revision, setRevision] = useState(0);
  function accept(next: Schema) { setSchema(next); setRevision(value => value + 1); }
  return <div className="demo-designer-example">
    <p className="demo-ui-note">同一张表单覆盖八种基础字段、布局、商品子表单、根字段联动和 demo:code 扩展。先编辑，再用工具栏“预览”填写；通过“保存 JSON / 加载 JSON”恢复结构，下方可验证实际填写 API。JSON 保存默认值与扩展数据，当前填写值单独读取。也可从空白开始添加组件。</p>
    <div className="demo-ui-actions">
      <Button variant="outline" onClick={() => accept(blank)}>从空白开始</Button>
      <Button variant="outline" onClick={() => accept(acceptanceSchema)}>恢复综合示例</Button>
    </div>
    <FormDesigner schema={schema} fields={fields} onSchemaChange={accept} />
    <details className="demo-designer-preview"><summary>查看生成结果与填写验证</summary>
      <div className="demo-layout"><FillingExample key={revision} schema={schema} />
        <pre className="demo-output" tabIndex={0} aria-label="当前设计 Schema">{JSON.stringify(schema, null, 2)}</pre>
      </div>
    </details>
  </div>;
}
