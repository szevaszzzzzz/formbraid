import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, CompositionEvent } from 'react';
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

export function TextProperty({ label, value, onChange, multiline = false }: { label: string; value: string; onChange(value: string): boolean; multiline?: boolean }) {
  return <DraftProperty label={label} value={value} kind="text" multiline={multiline} onChange={value => onChange(value as string)} />;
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

/** 宿主回传本次修改时保留输入原文；外部替换和历史回放仍由属性值 / inspector key 同步。 */
function usePropertyDraft<T>(value: T, key: string) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState('');
  const echo = useRef<string | null>(null);
  useEffect(() => {
    if (echo.current !== key) setDraft(value);
    echo.current = null;
    setError('');
  }, [key]);
  function publish(nextKey: string, change: () => boolean) {
    echo.current = nextKey;
    const accepted = change();
    if (!accepted) echo.current = null;
    setError(accepted ? '' : '未生效，请查看下方诊断。');
  }
  return { draft, setDraft, error, setError, publish };
}

/** 合法输入即时提交；不完整数字 / JSON 留在本地，不让规范化后的回传打断光标或重排文本。 */
export function DraftProperty({ label, value, kind = 'json', onChange, unit, placeholder, multiline = false }: {
  label: string; value: JsonValue | undefined; kind?: 'json' | 'number' | 'text';
  onChange(value: JsonValue | undefined): boolean; unit?: string; placeholder?: string; multiline?: boolean;
}) {
  const id = useId();
  const composing = useRef(false);
  const format = (value: JsonValue | undefined) => value === undefined ? '' : kind === 'text' && typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  const { draft, setDraft, error, setError, publish } = usePropertyDraft(format(value), format(value));
  function update(text: string, reportIncomplete = false) {
    let next: JsonValue | undefined;
    try {
      if (kind === 'text') next = text;
      else if (!text.trim()) next = undefined;
      else if (kind === 'number') {
        if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text.trim())) throw new Error();
        next = Number(text);
        if (!Number.isFinite(next)) throw new Error();
      } else next = JSON.parse(text) as JsonValue;
    } catch {
      setError(reportIncomplete ? kind === 'number' ? '请输入完整有效的数字。' : '请输入完整合法的 JSON。' : '');
      return;
    }
    // 失焦 / Enter 只检查未完成输入；合法变更已在输入事件中提交。
    if (!reportIncomplete) publish(format(next), () => onChange(next));
  }
  const inputProps = {
    id, value: draft, placeholder,
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setDraft(event.target.value);
      if (!composing.current) update(event.target.value);
    },
    onCompositionStart: () => { composing.current = true; },
    onCompositionEnd: (event: CompositionEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      composing.current = false;
      setDraft(event.currentTarget.value);
      update(event.currentTarget.value);
    },
    onBlur: () => { if (!composing.current) update(draft, true); },
    'aria-invalid': !!error,
    'aria-describedby': [unit && `${id}-unit`, error && `${id}-error`].filter(Boolean).join(' ') || undefined,
  };
  return <div className="formbraid-designer-property"><label htmlFor={id}>{label}</label>
    {kind === 'json' || multiline ? <Textarea {...inputProps} />
      : <div className="formbraid-designer-property-value"><Input {...inputProps} inputMode={kind === 'number' ? 'decimal' : undefined}
        onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && !composing.current) { event.preventDefault(); update(draft, true); } }} />
        {unit && <span id={`${id}-unit`} className="formbraid-designer-note">{unit}</span>}
      </div>}
    {error && <p id={`${id}-error`} role="alert" className="formbraid-designer-property-error">{error}</p>}
  </div>;
}

export function PathProperty({ path, onChange }: { path: readonly string[]; onChange(path: string[]): boolean }) {
  const id = useId();
  const composing = useRef(false);
  const { draft, setDraft, error, setError, publish } = usePropertyDraft([...path], JSON.stringify(path));
  function update(next: string[], reportIncomplete = false) {
    if (next.some(segment => segment.length === 0)) {
      setError(reportIncomplete ? '请填写完整的业务路径。' : '');
      return;
    }
    if (!reportIncomplete) publish(JSON.stringify(next), () => onChange(next));
  }
  function edit(index: number, value: string) {
    const next = draft.map((segment, current) => current === index ? value : segment);
    setDraft(next);
    if (!composing.current) update(next);
  }
  return <div className="formbraid-designer-property"><span>业务路径</span>
    {draft.map((segment, index) => <div key={index} className="formbraid-designer-choice"><Input aria-label={`业务路径第${index + 1}段`} value={segment}
      onChange={event => edit(index, event.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={event => { composing.current = false; edit(index, event.currentTarget.value); }}
      onBlur={() => { if (!composing.current) update(draft, true); }} />
      {draft.length > 1 && <Button variant="ghost" size="icon-sm" aria-label={`移除业务路径第${index + 1}段`}
        onClick={() => { const next = draft.filter((_, current) => current !== index); setDraft(next); update(next); }}>×</Button>}</div>)}
    <div className="formbraid-designer-choice"><Button variant="outline" size="sm" onClick={() => { setDraft([...draft, '']); setError(''); }}>添加路径段</Button></div>
    {error && <p id={`${id}-error`} role="alert" className="formbraid-designer-property-error">{error}</p>}
  </div>;
}
