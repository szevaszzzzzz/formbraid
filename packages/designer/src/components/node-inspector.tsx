import { useEffect, useId, useState } from 'react';
import type { FieldNode, GridColumnNode, GridNode, JsonObject, JsonValue, SchemaNode } from '@myformbraid/core';
import { Plus } from 'lucide-react';
import { Button, Checkbox, Input } from '@myformbraid/renderer/ui';
import type { DesignerController } from '../state/use-designer';
import { PropertyGroup, PropertyRow, PropertySection } from './property-layout';
import { ComponentIcon } from './component-icon';
import { nodeTitle } from '../state/catalog';
import { setNodeValue, setProperty } from '../state/schema';
import { BooleanProperty, DraftProperty, NumberRangeProperty, PathProperty, SegmentedProperty, SelectProperty, TextProperty } from './property-controls';
import { ChoicesEditor } from './choices-editor';

interface PropertySpec { key: string; label: string; kind: 'text' | 'number'; multiline?: boolean; unit?: string }
const props: Partial<Record<SchemaNode['component'], PropertySpec[]>> = {
  'text-input': [{ key: 'placeholder', label: '占位提示', kind: 'text' }],
  'text-area': [{ key: 'placeholder', label: '占位提示', kind: 'text' }, { key: 'rows', label: '显示行数', kind: 'number' }],
  'number-input': [{ key: 'placeholder', label: '占位提示', kind: 'text' }, { key: 'step', label: '步长', kind: 'number' }],
  select: [{ key: 'placeholder', label: '占位提示', kind: 'text' }],
  toggle: [{ key: 'text', label: '开关文案', kind: 'text' }],
  'date-picker': [{ key: 'placeholder', label: '占位提示', kind: 'text' }],
  grid: [{ key: 'gap', label: '栅格间距', kind: 'number', unit: 'px' }],
  'grid-column': [{ key: 'span', label: '列跨度', kind: 'number' }],
  card: [{ key: 'title', label: '分组标题', kind: 'text' }, { key: 'description', label: '分组说明', kind: 'text', multiline: true }],
  text: [{ key: 'content', label: '文本内容', kind: 'text', multiline: true }],
  divider: [{ key: 'text', label: '分隔文案', kind: 'text' }],
  repeater: [{ key: 'addLabel', label: '新增按钮文案', kind: 'text' }],
};
const orientations = [{ label: '横向', value: 'horizontal' }, { label: '纵向', value: 'vertical' }];
const gridPresets = [
  { label: '两列 (12+12)', spans: [12, 12] },
  { label: '三列 (8+8+8)', spans: [8, 8, 8] },
  { label: '左窄右宽 (8+16)', spans: [8, 16] },
] as const;
const columnSpans = [6, 8, 12, 16, 24] as const;

function nextColumnId(occupied: Set<string>): string {
  let index = 1;
  while (occupied.has(`grid-column_${index}`)) index++;
  const id = `grid-column_${index}`;
  occupied.add(id);
  return id;
}

/** 按预设更新栅格列宽，仅裁减尾部空列，保留含子节点的已有列。 */
function applyGridSpans(grid: GridNode, spans: readonly number[], occupied: Set<string>): GridNode {
  const columns: GridColumnNode[] = grid.children.map((column, index) => index < spans.length
    ? { ...column, props: { ...column.props, span: spans[index]! } }
    : column);
  while (columns.length < spans.length) {
    columns.push({ id: nextColumnId(occupied), kind: 'layout', component: 'grid-column', props: { span: spans[columns.length]! }, children: [] });
  }
  while (columns.length > spans.length && columns.at(-1)!.children.length === 0) {
    columns.pop();
  }
  return { ...grid, children: columns };
}

function DateBoundProperty({ label, value, onChange }: { label: string; value: string | undefined; onChange(value: string | undefined): boolean }) {
  const id = useId();
  const [draft, setDraft] = useState(value ?? '');
  const [error, setError] = useState('');
  useEffect(() => { setDraft(value ?? ''); setError(''); }, [value]);
  return <PropertyRow label={label} htmlFor={id}
    message={error && <p id={`${id}-error`} role="alert" className="formbraid-designer-property-error">{error}</p>}>
    <Input id={id} type="date" value={draft} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
      onChange={event => {
        const next = event.target.value;
        setDraft(next);
        const accepted = onChange(next || undefined);
        setError(accepted ? '' : '日期范围无效（最早日期不能晚于最晚日期）。');
      }} />
  </PropertyRow>;
}

export function NodeInspector({ designer }: { designer: DesignerController }) {
  const id = useId();
  const node = designer.selected?.node;
  if (!node) return <p className="formbraid-designer-note">选择画布节点后编辑属性。左侧添加到表单根级。</p>;
  const data = node.props as unknown as JsonObject | undefined;
  const item = designer.catalog.find(item => item.component === node.component);
  const definition = item?.definition;
  const property = (section: 'label' | 'state' | 'props' | 'validation', key: string, value: JsonValue | undefined, merge = false) =>
    designer.update(node.id, current => setProperty(current, section, key, value), merge ? `node:${node.id}:${section}.${key}` : undefined);
  const initial = (value: JsonValue | undefined, merge = false) =>
    designer.update(node.id, current => setNodeValue(current, 'initialValue', value), merge ? `node:${node.id}:initialValue` : undefined);
  const lengths = node.kind === 'collection' || ['text-input', 'text-area', 'checkbox-group'].includes(node.component) || node.component.includes(':');
  const numeric = node.component === 'number-input' || node.component.includes(':');
  const text = ['text-input', 'text-area'].includes(node.component) || node.component.includes(':');
  const validation = 'validation' in node ? node.validation : undefined;
  const validationData = validation as Record<string, JsonValue> | undefined;

  const componentProps = props[node.component] ?? [];
  const hasChoices = ['radio-group', 'checkbox-group', 'select'].includes(node.component);
  const hasValidation = (node.kind === 'field' || node.kind === 'collection') && (lengths || numeric || text);
  const hasLabel = node.kind === 'field' || node.kind === 'collection';
  const title = nodeTitle(node, designer.catalog);
  const type = item?.label ?? node.component;

  const hasLabelOverride = node.kind === 'field' && (node.label?.position !== undefined || node.label?.align !== undefined || node.label?.width !== undefined);
  const hasDeviceOverride = node.view?.devices !== undefined && node.view.devices.length < 2;
  const hasLayoutOrDeviceOverride = hasLabelOverride || hasDeviceOverride;
  const isFormDataNode = node.kind === 'field' || node.kind === 'collection';

  return <div className="formbraid-designer-property-groups">
    <div className="formbraid-designer-property-context">
      <span className="formbraid-designer-property-icon"><ComponentIcon component={node.component} /></span>
      <h3 title={title}>{title}</h3>
      <span className="formbraid-designer-type-badge" title={type}>{type}</span>
    </div>

    <PropertySection title="基础设置">
      <div key={designer.inspectorEpoch} className="formbraid-designer-stack">
        {hasLabel && <TextProperty label={node.kind === 'collection' ? '标题' : '标签'} value={node.label?.text ?? ''} onChange={value => property('label', 'text', value, true)} />}
        {'binding' in node && <PathProperty path={node.binding.path} onChange={path => designer.update(node.id, current => 'binding' in current ? { ...current, binding: { path } } : current, `node:${node.id}:binding.path`)} />}
        {node.component === 'repeater' && <NumberRangeProperty label="行数范围" minLabel="初始行数" maxLabel="行数上限" minPlaceholder="初始" maxPlaceholder="上限"
          minValue={data?.initialRowCount} maxValue={data?.maxRows}
          onMinChange={value => property('props', 'initialRowCount', value, true)} onMaxChange={value => property('props', 'maxRows', value, true)} />}
        {componentProps.map(item => <DraftProperty key={item.key} label={item.label} value={data?.[item.key]} kind={item.kind} multiline={item.multiline ?? false} {...(item.unit ? { unit: item.unit } : {})}
          onChange={value => property('props', item.key, value, true)} />)}
        {node.component === 'date-picker' && <>
          <DateBoundProperty label="最早日期" value={typeof data?.min === 'string' ? data.min : undefined} onChange={value => property('props', 'min', value)} />
          <DateBoundProperty label="最晚日期" value={typeof data?.max === 'string' ? data.max : undefined} onChange={value => property('props', 'max', value)} />
        </>}
        {node.component === 'grid' && <div className="formbraid-designer-property formbraid-designer-property-inline formbraid-designer-property-start">
          <span className="formbraid-designer-property-label">列布局预设</span>
          <div className="formbraid-designer-property-control">
            <div className="formbraid-designer-preset-group">
              {gridPresets.map(preset => <Button key={preset.label} variant="outline" size="sm" onClick={() => {
                const occupied = new Set(designer.index.keys());
                designer.update(node.id, current => current.component === 'grid' ? applyGridSpans(current, preset.spans, occupied) : current);
              }}>{preset.label}</Button>)}
              <Button variant="outline" size="sm" onClick={() => designer.add('grid-column')}><Plus aria-hidden="true" />添加一列</Button>
            </div>
          </div>
        </div>}
        {node.component === 'grid-column' && <div className="formbraid-designer-property formbraid-designer-property-inline formbraid-designer-property-start">
          <span className="formbraid-designer-property-label">快捷跨度</span>
          <div className="formbraid-designer-property-control">
            <div className="formbraid-designer-preset-group">
              {columnSpans.map(span => <Button key={span} variant={(node.props?.span ?? 24) === span ? 'secondary' : 'outline'} size="sm"
                aria-pressed={(node.props?.span ?? 24) === span} onClick={() => property('props', 'span', span)}>{span} 列</Button>)}
            </div>
          </div>
        </div>}
        {definition?.properties?.map(item => {
          const value = Object.hasOwn(data ?? {}, item.key) ? data![item.key] : definition.defaultProps?.[item.key];
          if (item.control === 'boolean') return <BooleanProperty key={item.key} label={item.label} value={value === true} onChange={value => property('props', item.key, value)} />;
          if (item.control === 'select') return <SelectProperty key={item.key} label={item.label} value={value} options={item.options!} onChange={value => property('props', item.key, value)} />;
          return <DraftProperty key={item.key} label={item.label} value={value} kind={item.control} onChange={value => property('props', item.key, value, true)} />;
        })}
        {hasChoices && <ChoicesEditor items={'choices' in node ? node.choices?.items : undefined} mergePrefix={`node:${node.id}`}
          onChange={(items, mergeKey) => designer.update(node.id, current => setNodeValue(current, 'choices', { items } as unknown as JsonValue), mergeKey)} />}
        {['radio-group', 'checkbox-group'].includes(node.component) && <SegmentedProperty label="选项排列" value={data?.orientation} unsetLabel="默认" options={orientations} onChange={value => property('props', 'orientation', value)} />}
        {node.kind === 'field' && <InitialValue node={node} fallback={definition?.defaultValue} onChange={initial} />}
        {node.kind === 'field' && node.initialValue === null && <p className="formbraid-designer-note">当前默认值为空值；可在“高级配置”中编辑其 JSON 表达。</p>}
        {hasLabel && <TextProperty label="帮助说明" value={node.label?.help ?? ''} placeholder="字段下方的提示文案" onChange={value => property('label', 'help', value, true)} />}
        {node.component === 'select' && <BooleanProperty label="允许清空" value={data?.clearable !== false} onChange={value => property('props', 'clearable', value)} />}
      </div>
    </PropertySection>

    <PropertySection title={isFormDataNode ? '校验与状态' : '交互状态'}>
      <div key={designer.inspectorEpoch} className="formbraid-designer-stack">
        {isFormDataNode && <BooleanProperty label="必填" value={validation?.required ?? false} onChange={value => property('validation', 'required', value)} />}
        {hasValidation && lengths && <NumberRangeProperty label="长度范围" minLabel="最小长度" maxLabel="最大长度"
          minValue={validationData?.minLength} maxValue={validationData?.maxLength}
          onMinChange={value => property('validation', 'minLength', value, true)} onMaxChange={value => property('validation', 'maxLength', value, true)} />}
        {hasValidation && numeric && <NumberRangeProperty label="数值范围" minLabel="最小值" maxLabel="最大值"
          minValue={validationData?.min} maxValue={validationData?.max}
          onMinChange={value => property('validation', 'min', value, true)} onMaxChange={value => property('validation', 'max', value, true)} />}
        {hasValidation && text && <SegmentedProperty label="格式校验" value={'format' in (validation ?? {}) ? (validation as { format?: string }).format : undefined} unsetLabel="不限制"
          options={[{ label: '邮箱', value: 'email' }, { label: '网址', value: 'url' }]} onChange={value => property('validation', 'format', value)} />}
        <BooleanProperty label="可见" value={node.state?.visible ?? true} onChange={value => property('state', 'visible', value)} />
        {node.kind !== 'display' && <>
          <BooleanProperty label="只读" value={node.state?.readOnly ?? false} onChange={value => property('state', 'readOnly', value)} />
          <BooleanProperty label="禁用" value={node.state?.disabled ?? false} onChange={value => property('state', 'disabled', value)} />
        </>}
      </div>
    </PropertySection>

    <PropertyGroup title={node.kind === 'field' ? '布局与终端' : '终端可见'} badge={hasLayoutOrDeviceOverride ? '已自定义' : undefined} resetKey={designer.inspectorEpoch}>
      {node.kind === 'field' && <>
        <SegmentedProperty label="标签位置" value={node.label?.position} unsetLabel="继承" options={[{ label: '左侧', value: 'start' }, { label: '上方', value: 'top' }]} onChange={value => property('label', 'position', value)} />
        <SegmentedProperty label="标签对齐" value={node.label?.align} unsetLabel="继承" options={[{ label: '起始', value: 'start' }, { label: '居中', value: 'center' }, { label: '末尾', value: 'end' }]} onChange={value => property('label', 'align', value)} />
        {(node.label?.position ?? designer.schema!.settings?.label?.position ?? 'start') === 'start' && <DraftProperty label="标签宽度" kind="number" value={node.label?.width}
          unit="px" placeholder={`继承表单 ${designer.schema!.settings?.label?.width ?? 100}`} onChange={value => property('label', 'width', value, true)} />}
      </>}
      {(['desktop', 'mobile'] as const).map(device => <BooleanProperty key={device} label={device === 'desktop' ? '桌面可见' : '移动端可见'} value={node.view?.devices?.includes(device) ?? true}
        onChange={visible => designer.update(node.id, current => ({ ...current, view: { devices: (['desktop', 'mobile'] as const).filter(item => item === device ? visible : current.view?.devices?.includes(item) ?? true) } }))} />)}
    </PropertyGroup>

    <PropertyGroup title="高级配置" resetKey={designer.inspectorEpoch}>
      {!hasLabel && <TextProperty label="设计名称" value={node.label?.text ?? ''} onChange={value => property('label', 'text', value, true)} />}
      <PropertyRow label="节点 ID" htmlFor={id}><Input id={id} readOnly value={node.id} /></PropertyRow>
      {isFormDataNode && <>
        <DraftProperty label="默认值 JSON" value={node.initialValue} onChange={value => initial(value, true)} />
        {Object.hasOwn(node, 'initialValue') && <Button variant="outline" size="sm" onClick={() => initial(undefined)}>使用组件默认值</Button>}
      </>}
      {hasChoices && <DraftProperty label="静态选项 JSON" value={'choices' in node ? node.choices?.items as unknown as JsonValue : undefined}
        onChange={value => designer.update(node.id, current => setNodeValue(current, 'choices', value === undefined ? undefined : { items: value }), `node:${node.id}:choices.json`)} />}
      {definition && <DraftProperty label="字段属性 JSON" value={data} onChange={value => designer.update(node.id, current => setNodeValue(current, 'props', value), `node:${node.id}:props.json`)} />}
    </PropertyGroup>
  </div>;
}

function InitialValue({ node, fallback, onChange }: { node: FieldNode; fallback: JsonValue | undefined; onChange(value: JsonValue | undefined, merge?: boolean): boolean }) {
  const id = useId();
  const value = node.initialValue === undefined ? fallback : node.initialValue;
  if (node.component === 'text-input' || node.component === 'text-area') return <TextProperty label="默认值" value={typeof value === 'string' ? value : ''} multiline={node.component === 'text-area'} onChange={next => onChange(next, true)} />;
  if (node.component === 'number-input') return <DraftProperty label="默认值" kind="number" value={value === null ? undefined : value} onChange={value => onChange(value ?? null, true)} />;
  if (node.component === 'toggle') return <BooleanProperty label="默认开启" value={value === true} onChange={next => onChange(next)} />;
  if (node.component === 'date-picker') return <PropertyRow label="默认值" htmlFor={id}><Input id={id} type="date" value={typeof value === 'string' ? value : ''} onChange={event => onChange(event.target.value || null)} /></PropertyRow>;
  if (node.component === 'select' || node.component === 'radio-group') return <SelectProperty label="默认值" value={value} options={[{ label: '空值', value: null }, ...(node.choices?.items ?? [])]} onChange={next => onChange(next)} />;
  if (node.component === 'checkbox-group') return <div className="formbraid-designer-property formbraid-designer-property-inline formbraid-designer-property-start">
    <span className="formbraid-designer-property-label">默认值</span>
    <div className="formbraid-designer-property-control">
      <div className="formbraid-designer-checkbox-list">{(node.choices?.items ?? []).map((item, index) => <label key={index} className="formbraid-designer-choice">
        <Checkbox checked={Array.isArray(value) && value.some(current => Object.is(current, item.value))} onCheckedChange={checked => {
          const previous = Array.isArray(value) ? value : [];
          onChange(checked ? [...previous, item.value] : previous.filter(current => !Object.is(current, item.value)));
        }} />{item.label}</label>)}</div>
    </div>
  </div>;
  return <DraftProperty label="默认值" value={value} onChange={next => onChange(next, true)} />;
}
