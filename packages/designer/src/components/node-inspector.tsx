import type { FieldNode, JsonObject, JsonValue, SchemaNode } from '@formbraid/core';
import { Button, Checkbox, Input } from '@formbraid/renderer/ui';
import type { DesignerController } from '../state/use-designer';
import { nodeTitle } from '../state/catalog';
import { setNodeValue, setProperty } from '../state/schema';
import { BooleanProperty, DraftProperty, PathProperty, RadioProperty, SelectProperty, TextProperty } from './property-controls';

interface PropertySpec { key: string; label: string; kind: 'text' | 'number' }
const props: Partial<Record<SchemaNode['component'], PropertySpec[]>> = {
  'text-input': [{ key: 'placeholder', label: '占位提示', kind: 'text' }],
  'text-area': [{ key: 'placeholder', label: '占位提示', kind: 'text' }, { key: 'rows', label: '显示行数', kind: 'number' }],
  'number-input': [{ key: 'placeholder', label: '占位提示', kind: 'text' }, { key: 'step', label: '步长', kind: 'number' }],
  select: [{ key: 'placeholder', label: '占位提示', kind: 'text' }],
  toggle: [{ key: 'text', label: '开关文案', kind: 'text' }],
  'date-picker': [{ key: 'placeholder', label: '占位提示', kind: 'text' }, { key: 'min', label: '最早日期', kind: 'text' }, { key: 'max', label: '最晚日期', kind: 'text' }],
  grid: [{ key: 'gap', label: '栅格间距', kind: 'number' }],
  'grid-column': [{ key: 'span', label: '列跨度', kind: 'number' }],
  card: [{ key: 'title', label: '分组标题', kind: 'text' }, { key: 'description', label: '分组说明', kind: 'text' }],
  text: [{ key: 'content', label: '文本内容', kind: 'text' }],
  divider: [{ key: 'text', label: '分隔文案', kind: 'text' }],
  repeater: [{ key: 'initialRowCount', label: '初始行数', kind: 'number' }, { key: 'maxRows', label: '行数上限', kind: 'number' }, { key: 'addLabel', label: '新增按钮文案', kind: 'text' }],
};
const orientations = [{ label: '横向', value: 'horizontal' }, { label: '纵向', value: 'vertical' }];

export function NodeInspector({ designer }: { designer: DesignerController }) {
  const node = designer.selected?.node;
  if (!node) return <p className="formbraid-designer-note">选择画布节点后编辑属性。左侧添加到表单根级。</p>;
  const data = node.props as unknown as JsonObject | undefined;
  const definition = designer.catalog.find(item => item.component === node.component)?.definition;
  const property = (section: 'label' | 'state' | 'props' | 'validation', key: string, value: JsonValue | undefined) =>
    designer.update(node.id, current => setProperty(current, section, key, value));
  const initial = (value: JsonValue | undefined) => designer.update(node.id, current => setNodeValue(current, 'initialValue', value));
  const lengths = node.kind === 'collection' || ['text-input', 'text-area', 'checkbox-group'].includes(node.component) || node.component.includes(':');
  const numeric = node.component === 'number-input' || node.component.includes(':');
  const text = ['text-input', 'text-area'].includes(node.component) || node.component.includes(':');
  const validation = 'validation' in node ? node.validation : undefined;
  const validationData = validation as Record<string, JsonValue> | undefined;

  return <div className="formbraid-designer-stack">
    <p className="formbraid-designer-note">正在编辑：{nodeTitle(node, designer.catalog)}</p>
    <TextProperty label="标签" value={node.label?.text ?? ''} onChange={value => property('label', 'text', value)} />
    {'binding' in node && <PathProperty path={node.binding.path} onChange={path => designer.update(node.id, current => 'binding' in current ? { ...current, binding: { path } } : current)} />}
    {node.kind === 'field' && <InitialValue node={node} fallback={definition?.defaultValue} onChange={initial} />}
    {node.kind === 'field' && node.initialValue === null && <p className="formbraid-designer-note">当前默认值为空值；可在“更多属性”中编辑其 JSON 表达。</p>}
    {(node.kind === 'field' || node.kind === 'collection') && <BooleanProperty label="必填" value={validation?.required ?? false} onChange={value => property('validation', 'required', value)} />}
    {['text-input', 'text-area', 'number-input', 'select', 'date-picker'].includes(node.component) && <TextProperty label="占位提示" value={typeof data?.placeholder === 'string' ? data.placeholder : ''} onChange={value => property('props', 'placeholder', value)} />}
    {(props[node.component] ?? []).filter(item => item.key !== 'placeholder' && (node.kind !== 'field' || ['toggle'].includes(node.component))).map(item =>
      <DraftProperty key={item.key} label={item.label} value={data?.[item.key]} kind={item.kind} onChange={value => property('props', item.key, value)} />)}
    {definition?.properties?.map(item => {
      const value = Object.hasOwn(data ?? {}, item.key) ? data![item.key] : definition.defaultProps?.[item.key];
      if (item.control === 'boolean') return <BooleanProperty key={item.key} label={item.label} value={value === true} onChange={value => property('props', item.key, value)} />;
      if (item.control === 'select') return <SelectProperty key={item.key} label={item.label} value={value} options={item.options!} onChange={value => property('props', item.key, value)} />;
      return <DraftProperty key={item.key} label={item.label} value={value} kind={item.control} onChange={value => property('props', item.key, value)} />;
    })}

    <details className="formbraid-designer-more"><summary>更多属性</summary><div className="formbraid-designer-stack">
      <label className="formbraid-designer-property">节点 ID<Input readOnly value={node.id} /></label>
      <TextProperty label="帮助说明" value={node.label?.help ?? ''} onChange={value => property('label', 'help', value)} multiline />
      <RadioProperty label="标签位置" value={node.label?.position} options={[{ label: '左侧', value: 'start' }, { label: '上方', value: 'top' }]} onChange={value => property('label', 'position', value)} />
      <RadioProperty label="标签对齐" value={node.label?.align} options={[{ label: '起始', value: 'start' }, { label: '居中', value: 'center' }, { label: '末尾', value: 'end' }]} onChange={value => property('label', 'align', value)} />
      {(node.label?.position ?? designer.schema!.settings?.label?.position ?? 'start') === 'start' && <DraftProperty label="标签宽度" kind="number" value={node.label?.width}
        unit="px" placeholder={`继承表单 ${designer.schema!.settings?.label?.width ?? 100}`} onChange={value => property('label', 'width', value)} />}
      <BooleanProperty label="可见" value={node.state?.visible ?? true} onChange={value => property('state', 'visible', value)} />
      <BooleanProperty label="只读" value={node.state?.readOnly ?? false} onChange={value => property('state', 'readOnly', value)} />
      <BooleanProperty label="禁用" value={node.state?.disabled ?? false} onChange={value => property('state', 'disabled', value)} />
      {(['desktop', 'mobile'] as const).map(device => <BooleanProperty key={device} label={device === 'desktop' ? '桌面可见' : '移动端可见'} value={node.view?.devices?.includes(device) ?? true}
        onChange={visible => designer.update(node.id, current => ({ ...current, view: { devices: (['desktop', 'mobile'] as const).filter(item => item === device ? visible : current.view?.devices?.includes(item) ?? true) } }))} />)}
      {(node.kind === 'field' || node.kind === 'collection') && <>
        <DraftProperty label="默认值 JSON" value={node.initialValue} onChange={initial} />
        {Object.hasOwn(node, 'initialValue') && <Button variant="outline" size="sm" onClick={() => initial(undefined)}>使用组件默认值</Button>}
        {lengths && ['minLength', 'maxLength'].map((key, index) => <DraftProperty key={key} label={index ? '最大长度' : '最小长度'} kind="number" value={validationData?.[key]}
          onChange={value => property('validation', key, value)} />)}
        {numeric && ['min', 'max'].map((key, index) => <DraftProperty key={key} label={index ? '最大值' : '最小值'} kind="number" value={validationData?.[key]}
          onChange={value => property('validation', key, value)} />)}
        {text && <RadioProperty label="格式校验" value={'format' in (validation ?? {}) ? (validation as { format?: string }).format : undefined}
          options={[{ label: '邮箱', value: 'email' }, { label: '网址', value: 'url' }]} onChange={value => property('validation', 'format', value)} />}
      </>}
      {(props[node.component] ?? []).filter(item => node.kind === 'field' && node.component !== 'toggle' && item.key !== 'placeholder').map(item =>
        <DraftProperty key={item.key} label={item.label} value={data?.[item.key]} kind={item.kind} onChange={value => property('props', item.key, value)} />)}
      {['radio-group', 'checkbox-group', 'select'].includes(node.component) && <DraftProperty label="静态选项" value={'choices' in node ? node.choices?.items as unknown as JsonValue : undefined}
        onChange={value => designer.update(node.id, current => setNodeValue(current, 'choices', value === undefined ? undefined : { items: value }))} />}
      {['radio-group', 'checkbox-group'].includes(node.component) && <RadioProperty label="选项排列" value={data?.orientation} options={orientations} onChange={value => property('props', 'orientation', value)} />}
      {node.component === 'select' && <BooleanProperty label="允许清空" value={data?.clearable !== false} onChange={value => property('props', 'clearable', value)} />}
      {definition && <DraftProperty label="字段属性 JSON" value={data} onChange={value => designer.update(node.id, current => setNodeValue(current, 'props', value))} />}
    </div></details>
  </div>;
}

function InitialValue({ node, fallback, onChange }: { node: FieldNode; fallback: JsonValue | undefined; onChange(value: JsonValue | undefined): boolean }) {
  const value = node.initialValue === undefined ? fallback : node.initialValue;
  if (node.component === 'text-input' || node.component === 'text-area') return <TextProperty label="默认值" value={typeof value === 'string' ? value : ''} multiline={node.component === 'text-area'} onChange={onChange} />;
  if (node.component === 'number-input') return <DraftProperty label="默认值" kind="number" value={value === null ? undefined : value} onChange={value => onChange(value ?? null)} />;
  if (node.component === 'toggle') return <BooleanProperty label="默认开启" value={value === true} onChange={onChange} />;
  if (node.component === 'date-picker') return <label className="formbraid-designer-property">默认值<Input type="date" value={typeof value === 'string' ? value : ''} onChange={event => onChange(event.target.value || null)} /></label>;
  if (node.component === 'select' || node.component === 'radio-group') return <SelectProperty label="默认值" value={value} options={[{ label: '空值', value: null }, ...(node.choices?.items ?? [])]} onChange={onChange} />;
  if (node.component === 'checkbox-group') return <div className="formbraid-designer-property"><span>默认值</span>{(node.choices?.items ?? []).map((item, index) => <label key={index} className="formbraid-designer-choice">
    <Checkbox checked={Array.isArray(value) && value.some(current => Object.is(current, item.value))} onCheckedChange={checked => {
      const previous = Array.isArray(value) ? value : [];
      onChange(checked ? [...previous, item.value] : previous.filter(current => !Object.is(current, item.value)));
    }} />{item.label}</label>)}</div>;
  return <DraftProperty label="默认值" value={value} onChange={onChange} />;
}
