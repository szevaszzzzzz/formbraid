import { useEffect, useId, useRef, useState } from 'react';
import type { ChangeEvent, CompositionEvent, KeyboardEvent } from 'react';
import type { JsonPrimitive, JsonValue } from '@myformbraid/core';
import { Plus, X } from 'lucide-react';
import { Button, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Switch, Textarea } from '@myformbraid/renderer/ui';
import { PropertyRow } from './property-layout';

interface ChoicePropertyProps {
  label: string; value: JsonValue | undefined; options: readonly { label: string; value: JsonPrimitive }[];
  onChange(value: JsonPrimitive | undefined): void; allowUnset?: boolean; unsetLabel?: string; inline?: boolean;
}


/** 两种展示共用 token 映射，避免 null / undefined / 数字 / 字符串被控件值混淆。 */
function propertyChoices({ value, options, onChange, allowUnset = true, unsetLabel = '使用默认配置' }: Omit<ChoicePropertyProps, 'label'>) {
  const items = [...(allowUnset ? [{ label: unsetLabel, value: 'unset' }] : []), ...options.map((item, index) => ({ label: item.label, value: `option-${index}` }))];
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

export function TextProperty({ label, value, onChange, placeholder, multiline = false, hideLabel = false }: {
  label: string; value: string; onChange(value: string): boolean; placeholder?: string; multiline?: boolean; hideLabel?: boolean;
}) {
  return <DraftProperty label={label} value={value} kind="text" {...(placeholder ? { placeholder } : {})} multiline={multiline} hideLabel={hideLabel} onChange={value => onChange(value as string)} />;
}

export function BooleanProperty({ label, value, onChange }: { label: string; value: boolean; onChange(value: boolean): void }) {
  const id = useId();
  return <div className="formbraid-designer-property formbraid-designer-property-inline formbraid-designer-switch-row">
    <label htmlFor={id} className="formbraid-designer-property-label">{label}</label>
    <div className="formbraid-designer-property-control">
      <Switch id={id} checked={value} onCheckedChange={onChange} />
    </div>
  </div>;
}

export function SelectProperty({ label, value, options, onChange, allowUnset = true, unsetLabel = '使用默认配置', inline = true }: ChoicePropertyProps) {
  const id = useId();
  const { items, selected, onValueChange } = propertyChoices({ value, options, onChange, allowUnset, unsetLabel });
  return <PropertyRow label={label} htmlFor={id} inline={inline}>
    <Select items={items} value={selected} onValueChange={onValueChange}>
      <SelectTrigger id={id}><SelectValue placeholder="当前值不在选项中" /></SelectTrigger>
      <SelectContent>{items.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
    </Select>
  </PropertyRow>;
}

/** 固定 2–4 项短枚举使用分段切换条，一键切换并保持无障碍单选组键盘行为。 */
export function SegmentedProperty({ label, value, options, onChange, allowUnset = true, unsetLabel = '默认' }: Omit<ChoicePropertyProps, 'inline'>) {
  const id = useId();
  const { items, selected, onValueChange } = propertyChoices({ value, options, onChange, allowUnset, unsetLabel });
  const activeIndex = items.findIndex(item => item.value === selected);
  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = -1;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % items.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    if (next < 0) return;
    event.preventDefault();
    onValueChange(items[next]!.value);
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  }
  return <div className="formbraid-designer-property formbraid-designer-property-inline">
    <span id={id} className="formbraid-designer-property-label">{label}</span>
    <div className="formbraid-designer-property-control">
      <div className="formbraid-designer-segmented" role="radiogroup" aria-labelledby={id}>
        {items.map((item, index) => {
          const checked = item.value === selected;
          const tabStop = checked || (activeIndex < 0 && index === 0);
          return <button key={item.value} type="button" role="radio" aria-checked={checked} tabIndex={tabStop ? 0 : -1}
            data-active={checked || undefined} className="formbraid-designer-segmented-item"
            onClick={() => onValueChange(item.value)} onKeyDown={event => onKeyDown(event, index)}>
            {item.label}
          </button>;
        })}
      </div>
    </div>
  </div>;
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
export function DraftProperty({ label, value, kind = 'json', onChange, unit, placeholder, multiline = false, hideLabel = false }: {
  label: string; value: JsonValue | undefined; kind?: 'json' | 'number' | 'text';
  onChange(value: JsonValue | undefined): boolean; unit?: string; placeholder?: string; multiline?: boolean; hideLabel?: boolean;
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
  const isBlock = kind === 'json' || multiline;
  return <PropertyRow label={label} htmlFor={id} inline={!hideLabel} alignStart={isBlock} hideLabel={hideLabel}
    message={error && <p id={`${id}-error`} role="alert" className="formbraid-designer-property-error">{error}</p>}>
    {isBlock ? <Textarea {...inputProps} />
      : <div className="formbraid-designer-property-value"><Input {...inputProps} inputMode={kind === 'number' ? 'decimal' : undefined}
        onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && !composing.current) { event.preventDefault(); update(draft, true); } }} />
        {unit && <span id={`${id}-unit`} className="formbraid-designer-note">{unit}</span>}
      </div>}
  </PropertyRow>;
}

/** 范围上下限同行输入，两侧独立草稿与即时提交，避免两行拉长属性栏。 */
export function NumberRangeProperty({ label, minLabel, maxLabel, minPlaceholder = '最小', maxPlaceholder = '最大', minValue, maxValue, onMinChange, onMaxChange }: {
  label: string; minLabel: string; maxLabel: string; minPlaceholder?: string; maxPlaceholder?: string;
  minValue: JsonValue | undefined; maxValue: JsonValue | undefined;
  onMinChange(value: JsonValue | undefined): boolean; onMaxChange(value: JsonValue | undefined): boolean;
}) {
  const id = useId();
  const minComp = useRef(false);
  const maxComp = useRef(false);
  const fmt = (value: JsonValue | undefined) => value === undefined ? '' : JSON.stringify(value);
  const minState = usePropertyDraft(fmt(minValue), fmt(minValue));
  const maxState = usePropertyDraft(fmt(maxValue), fmt(maxValue));
  function parseAndCommit(text: string, state: typeof minState, commit: (value: JsonValue | undefined) => boolean, reportIncomplete = false) {
    let next: JsonValue | undefined;
    try {
      if (!text.trim()) next = undefined;
      else {
        if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text.trim())) throw new Error();
        next = Number(text);
        if (!Number.isFinite(next)) throw new Error();
      }
    } catch {
      state.setError(reportIncomplete ? '请输入完整有效的数字。' : '');
      return;
    }
    if (!reportIncomplete) state.publish(fmt(next), () => commit(next));
  }
  const error = minState.error || maxState.error;
  return <div className="formbraid-designer-property formbraid-designer-property-inline" role="group" aria-labelledby={`${id}-label`}>
    <span id={`${id}-label`} className="formbraid-designer-property-label">{label}</span>
    <div className="formbraid-designer-property-control">
      <div className="formbraid-designer-range">
        <Input aria-label={minLabel} placeholder={minPlaceholder} inputMode="decimal" value={minState.draft}
          aria-invalid={!!minState.error} aria-describedby={error ? `${id}-error` : undefined}
          onChange={event => { minState.setDraft(event.target.value); if (!minComp.current) parseAndCommit(event.target.value, minState, onMinChange); }}
          onCompositionStart={() => { minComp.current = true; }}
          onCompositionEnd={event => { minComp.current = false; minState.setDraft(event.currentTarget.value); parseAndCommit(event.currentTarget.value, minState, onMinChange); }}
          onBlur={() => { if (!minComp.current) parseAndCommit(minState.draft, minState, onMinChange, true); }}
          onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && !minComp.current) { event.preventDefault(); parseAndCommit(minState.draft, minState, onMinChange, true); } }} />
        <span className="formbraid-designer-range-sep" aria-hidden="true">–</span>
        <Input aria-label={maxLabel} placeholder={maxPlaceholder} inputMode="decimal" value={maxState.draft}
          aria-invalid={!!maxState.error} aria-describedby={error ? `${id}-error` : undefined}
          onChange={event => { maxState.setDraft(event.target.value); if (!maxComp.current) parseAndCommit(event.target.value, maxState, onMaxChange); }}
          onCompositionStart={() => { maxComp.current = true; }}
          onCompositionEnd={event => { maxComp.current = false; maxState.setDraft(event.currentTarget.value); parseAndCommit(event.currentTarget.value, maxState, onMaxChange); }}
          onBlur={() => { if (!maxComp.current) parseAndCommit(maxState.draft, maxState, onMaxChange, true); }}
          onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing && !maxComp.current) { event.preventDefault(); parseAndCommit(maxState.draft, maxState, onMaxChange, true); } }} />
      </div>
    </div>
    {error && <div className="formbraid-designer-property-message"><p id={`${id}-error`} role="alert" className="formbraid-designer-property-error">{error}</p></div>}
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
  return <div className="formbraid-designer-property formbraid-designer-property-inline formbraid-designer-property-start">
    <span className="formbraid-designer-property-label">业务路径</span>
    <div className="formbraid-designer-property-control">
      <div className="formbraid-designer-path-stack">
        {draft.map((segment, index) => <div key={index} className="formbraid-designer-choice">
          <Input aria-label={`业务路径第${index + 1}段`} value={segment}
            onChange={event => edit(index, event.target.value)} aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={event => { composing.current = false; edit(index, event.currentTarget.value); }}
            onBlur={() => { if (!composing.current) update(draft, true); }} />
          {draft.length > 1 && <Button variant="ghost" size="icon-xs" aria-label={`移除业务路径第${index + 1}段`} title="移除此路径段"
            onClick={() => { const next = draft.filter((_, current) => current !== index); setDraft(next); update(next); }}><X aria-hidden="true" /></Button>}
        </div>)}
        <Button variant="ghost" size="xs" className="formbraid-designer-path-add"
          onClick={() => { setDraft([...draft, '']); setError(''); }}><Plus aria-hidden="true" />添加路径段</Button>
      </div>
    </div>
    {error && <div className="formbraid-designer-property-message"><p id={`${id}-error`} role="alert" className="formbraid-designer-property-error">{error}</p></div>}
  </div>;
}
