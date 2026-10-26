import { lazy, Suspense, useRef, useState } from 'react';
import { Button } from '@base-ui/react/button';
import { FormRenderer } from '@formbraid/renderer';
import type { FormRendererHandle, ValuesChange } from '@formbraid/renderer';
import { basicSchema, codeField, fullSchema, layoutSchema, repeaterSchema, rulesSchema } from './examples';

const DesignerUiExample = lazy(() => import('./DesignerUiExample'));
const DesignerExample = lazy(() => import('./DesignerExample'));
type Example = 'basic' | 'full' | 'layout' | 'repeater' | 'rules' | 'designer-ui' | 'designer';
const schemas = { basic: basicSchema, full: fullSchema, layout: layoutSchema, repeater: repeaterSchema, rules: rulesSchema };

export function App() {
  const api = useRef<FormRendererHandle>(null);
  const [example, setExample] = useState<Example>('basic');
  const [readOnly, setReadOnly] = useState(false);
  const [result, setResult] = useState<unknown>({ message: '填写后，点击下方操作查看 API 返回结果。' });
  const [event, setEvent] = useState<ValuesChange | null>(null);
  const [message, setMessage] = useState('准备填写');

  function switchExample(next: Example) {
    setExample(next); setReadOnly(false); setEvent(null);
    setResult({ message: '已切换为独立的表单实例。' }); setMessage('准备填写');
  }

  async function validate() {
    if (!api.current) return;
    const checked = await api.current.validate();
    setResult(checked);
    setMessage(checked.valid ? '校验通过，可以使用返回值提交。' : '校验未通过，请检查标记的字段。');
  }
  return (
    <main className="formbraid formbraid-app">
      <header className="demo-header">
        <div><p className="eyebrow">织表 · React 表单组件库</p><h1>FormBraid</h1><p className="intro">用同一份 Schema，完成填写与取值。</p></div>
        <span className="demo-stage">P1 · 首版综合示例</span>
      </header>
      <nav className="demo-tabs" aria-label="示例范围">
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-ghost demo-tab" aria-pressed={example === 'basic'} onClick={() => switchExample('basic')}>基础表单</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-ghost demo-tab" aria-pressed={example === 'full'} onClick={() => switchExample('full')}>全部字段与扩展</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-ghost demo-tab" aria-pressed={example === 'layout'} onClick={() => switchExample('layout')}>布局与自适应</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-ghost demo-tab" aria-pressed={example === 'repeater'} onClick={() => switchExample('repeater')}>子表单</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-ghost demo-tab" aria-pressed={example === 'rules'} onClick={() => switchExample('rules')}>字段联动</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-ghost demo-tab" aria-pressed={example === 'designer-ui'} onClick={() => switchExample('designer-ui')}>设计器 UI</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-ghost demo-tab" aria-pressed={example === 'designer'} onClick={() => switchExample('designer')}>表单设计</Button>
      </nav>
      {example === 'designer-ui' ? <Suspense fallback={<p role="status">正在加载设计器基础 UI…</p>}><DesignerUiExample /></Suspense> :
      example === 'designer' ? <Suspense fallback={<p role="status">正在加载表单设计器…</p>}><DesignerExample /></Suspense> :
      <div className="demo-layout" data-example={example}>
        <section className="demo-form-panel" aria-labelledby="form-title">
          <div className="section-heading"><h2 id="form-title">填写示例</h2><Button className="formbraid-button formbraid-button-size-sm formbraid-button-variant-ghost" aria-pressed={readOnly} onClick={() => setReadOnly(!readOnly)}>{readOnly ? '切换为填写' : '切换为只读'}</Button></div>
          <FormRenderer key={example} ref={api} schema={schemas[example]} fields={example === 'basic' ? [] : [codeField]}
            mode={readOnly ? 'readOnly' : 'edit'} onValuesChange={setEvent} />
          <div className="demo-actions" onMouseDown={event => event.preventDefault()}>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-default" onClick={validate}>校验并读取</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-outline" onClick={() => { if (api.current) { setResult({ values: api.current.getValues() }); setMessage('已读取当前值，未执行校验。'); } }}>读取当前值</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-outline" onClick={() => {
              if (!api.current) return;
              const applied = api.current.setValues({ profile: { name: '林知' }, age: 28, city: 'shanghai', enabled: true,
                ...(example === 'repeater' ? { items: [
                  { product: { name: '便签' }, quantity: 2, unit: 'box', code: 'A001', arrival: '2026-10-22' },
                  { product: { name: '签字笔' }, quantity: 5, unit: 'piece', code: 'B002', arrival: null },
                ] } : {}),
                ...(example === 'rules' ? { city: 'other', contact: { reason: '当前城市不在列表中', email: 'lin@example.com' }, lockCode: true, code: 'A001' } : {}),
              });
              setResult({ ...applied, values: api.current.getValues() }); setMessage(applied.ok ? '示例数据已回填，重置基线保持不变。' : '回填未通过。');
            }}>回填示例</Button>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-outline" onClick={() => { if (api.current) { api.current.reset(); setResult({ values: api.current.getValues() }); setMessage('已恢复首次初始化的值。'); } }}>重置</Button>
          </div>
          <p className="demo-feedback" role="status">{message}</p>
          <details className="demo-boundaries"><summary>验证非法回填</summary><p>将数字字段写成字符串，整次操作会被拒绝。</p>
            <Button className="formbraid-button formbraid-button-size-default formbraid-button-variant-outline" onClick={() => {
              if (!api.current) return;
              const applied = api.current.setValues({ profile: { name: '不应写入' }, age: '错误类型' });
              setResult({ ...applied, values: api.current.getValues() }); setMessage('非法回填已拒绝，当前值保持不变。');
            }}>尝试非法回填</Button>
          </details>
        </section>
        <aside className="demo-output-panel" aria-labelledby="output-title">
          <div className="section-heading"><h2 id="output-title">返回结果</h2><span className="demo-output-type">JSON</span></div>
          <pre className="demo-output" tabIndex={0} aria-label="API 返回结果">{JSON.stringify(result, null, 2)}</pre>
          <div className="demo-event"><h3>最近一次值变更</h3>
            {event ? <p><span className="demo-origin">{event.origin}</span><span>{event.changedPaths.map(path => JSON.stringify(path)).join(' · ')}</span></p>
              : <p>初始化、无变化的回填和只读切换不发送值变更事件。</p>}
          </div>
        </aside>
      </div>}
      <footer>当前支持八种基础字段、实例级叶子字段扩展、PC/H5 布局、单层子表单与根字段联动；设计器支持添加、拖拽、属性编辑、复制删除、撤销重做、原生 JSON 存取与预览，VForm3 兼容暂缓。</footer>
    </main>
  );
}
