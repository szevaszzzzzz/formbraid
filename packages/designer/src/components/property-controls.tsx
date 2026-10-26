import { useEffect, useId, useState } from 'react';
import type { JsonPrimitive, JsonValue } from '@formbraid/core';
import { Button, Input, RadioGroup, RadioItem, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, Textarea } from '@formbraid/renderer/ui';

interface ChoicePropertyProps {
  label: string; value: JsonValue | undefined; options: readonly { label: string; value: JsonPrimitive }[];
  onChange(value: JsonPrimitive | undefined): void; allowUnset?: boolean;
}


/** 两种展示共用 token 映射，避免 null / undefined / 数字 / 字符串被控件值混淆。 */
function propertyChoices({ value, options, onChange, allowUnset = true }: Omit<ChoicePropertyProps, 'label'>) {
  const items = [...(allowUnset ? [{ label: '使用默认配置', value: 'unset' }] : []), ...options.map((item, index) => ({ label: item.label, value: `option-${index}` }))];
  const index = options.findIndex(item => Object.is(item.value, value));
  const selected = value === undefined ? 'unset' : index < 0 ? null : `option-${index}`;
  function onValueChange(next: unknown) {
    if (next === 'unset') onChange(undefined);
    else if (typeof next === 'string' && next.startsWith('option-')) {
      const option = options[Number(next.slice(7))];
      if (option) onChange(option.value);
    }
  }
  return { items, selected, onValueChange };
}

export function TextProperty({ label, value, onChange, multiline = false }: { label: string; value: string; onChange(value: string): void; multiline?: boolean }) {
  const id = useId();
  return <div className="formbraid-designer-property"><label htmlFor={id}>{label}</label>{multiline
    ? <Textarea id={id} value={value} onChange={event => onChange(event.target.value)} />
    : <Input id={id} value={value} onChange={event => onChange(event.target.value)} />}</div>;
}

export function BooleanProperty({ label, value, onChange }: { label: string; value: boolean; onChange(value: boolean): void }) {
  const id = useId();
  return <div className="formbraid-designer-choice"><Switch id={id} checked={value} onCheckedChange={onChange} /><label htmlFor={id}>{label}</label></div>;
}

export function SelectProperty({ label, value, options, onChange, allowUnset = true }: ChoicePropertyProps) {
  const id = useId();
  const { items, selected, onValueChange } = propertyChoices({ value, options, onChange, allowUnset });
  return <div className="formbraid-designer-property"><label htmlFor={id}>{label}</label>
    <Select items={items} value={selected} onValueChange={onValueChange}>
      <SelectTrigger id={id}><SelectValue placeholder="当前值不在选项中" /></SelectTrigger>
      <SelectContent>{items.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
    </Select>
  </div>;
}

/** 内置短枚举直接展示；默认配置仍表示删除覆盖值，而非写入一个默认值。 */
export function RadioProperty({ label, value, options, onChange, allowUnset = true }: ChoicePropertyProps) {
  const id = useId();
  const { items, selected, onValueChange } = propertyChoices({ value, options, onChange, allowUnset });
  return <fieldset className="formbraid-designer-radio-property"><legend id={id}>{label}</legend>
    <RadioGroup aria-labelledby={id} className="formbraid-designer-radio-options" value={selected}
      onValueChange={onValueChange}>
      {items.map(item => <label key={item.value} className="formbraid-designer-choice"><RadioItem value={item.value} /><span>{item.label}</span></label>)}
    </RadioGroup>
  </fieldset>;
}

/** 非完整数字、JSON 等保留为局部草稿；点击应用才提交整个属性。 */
export function DraftProperty({ label, value, kind = 'json', onApply }: { label: string; value: JsonValue | undefined; kind?: 'json' | 'number' | 'text'; onApply(value: JsonValue | undefined): boolean }) {
  const id = useId();
  const text = value === undefined ? '' : kind === 'text' && typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  const [draft, setDraft] = useState(text);
  const [error, setError] = useState('');
  useEffect(() => { setDraft(text); setError(''); }, [text]);
  function apply() {
    try {
      let value: JsonValue | undefined;
      if (kind === 'text') value = draft;
      else if (!draft.trim()) value = undefined;
      else if (kind === 'number') { value = Number(draft); if (!Number.isFinite(value)) throw new Error(); }
      else value = JSON.parse(draft) as JsonValue;
      setError(onApply(value) ? '' : '未应用，请查看下方诊断。');
    } catch { setError(kind === 'number' ? '请输入有效数字。' : '请输入合法 JSON。'); }
  }
  return <div className="formbraid-designer-property"><label htmlFor={id}>{label}</label>
    {kind === 'json' ? <Textarea id={id} value={draft} onChange={event => setDraft(event.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
      : <Input id={id} value={draft} inputMode={kind === 'number' ? 'decimal' : undefined} onChange={event => setDraft(event.target.value)}
        onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); apply(); } }} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />}
    <Button variant="outline" size="sm" onClick={apply}>应用{label}</Button>
    {error && <p id={`${id}-error`} role="alert" className="formbraid-designer-property-error">{error}</p>}
  </div>;
}

export function PathProperty({ path, onApply }: { path: readonly string[]; onApply(path: string[]): boolean }) {
  const [draft, setDraft] = useState([...path]);
  const [error, setError] = useState(false);
  const key = JSON.stringify(path);
  useEffect(() => { setDraft([...path]); setError(false); }, [key]);
  return <div className="formbraid-designer-property"><span>业务路径</span>
    {draft.map((segment, index) => <div key={index} className="formbraid-designer-choice"><Input aria-label={`业务路径第${index + 1}段`} value={segment}
      onChange={event => setDraft(draft.map((value, current) => current === index ? event.target.value : value))} aria-invalid={error} />
      {draft.length > 1 && <Button variant="ghost" size="icon-sm" aria-label={`移除业务路径第${index + 1}段`} onClick={() => setDraft(draft.filter((_, current) => current !== index))}>×</Button>}</div>)}
    <div className="formbraid-designer-choice"><Button variant="outline" size="sm" onClick={() => setDraft([...draft, ''])}>添加路径段</Button>
      <Button variant="outline" size="sm" onClick={() => setError(!onApply(draft))}>应用业务路径</Button></div>
    {error && <p role="alert" className="formbraid-designer-property-error">未应用，请查看下方诊断。</p>}
  </div>;
}
