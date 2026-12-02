import { useEffect, useId, useRef, useState } from 'react';
import type { ChoiceItem, ChoiceValue } from '@myformbraid/core';
import { ArrowDown, ArrowUp, Plus, Trash2, Upload } from 'lucide-react';
import { Button, Checkbox, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Textarea } from '@myformbraid/renderer/ui';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';

type ValueKind = 'string' | 'number' | 'boolean';

interface ChoiceRowDraft {
  id: string;
  label: string;
  kind: ValueKind;
  text: string;
  boolValue: boolean;
  disabled: boolean;
}

const numberPattern = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;
const valueKinds = [
  { label: '文本', value: 'string' },
  { label: '数字', value: 'number' },
  { label: '布尔', value: 'boolean' },
] as const;
const boolOptions = [
  { label: 'true', value: 'true' },
  { label: 'false', value: 'false' },
] as const;

function toDraft(item: ChoiceItem, id: string): ChoiceRowDraft {
  const kind: ValueKind = typeof item.value === 'number' ? 'number' : typeof item.value === 'boolean' ? 'boolean' : 'string';
  return {
    id,
    label: item.label,
    kind,
    text: kind === 'boolean' ? '' : String(item.value),
    boolValue: item.value === true,
    disabled: item.disabled === true,
  };
}

function parseDrafts(rows: readonly ChoiceRowDraft[]): { items: ChoiceItem[]; error: string } | { items: null; error: string; incomplete?: boolean } {
  const items: ChoiceItem[] = [];
  const seen = new Set<string>();
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index]!;
    let value: ChoiceValue;
    if (row.kind === 'string') {
      value = row.text;
    } else if (row.kind === 'boolean') {
      value = row.boolValue;
    } else {
      const trimmed = row.text.trim();
      if (!trimmed || !numberPattern.test(trimmed)) {
        return { items: null, error: `第 ${index + 1} 项请输入完整有效的数字值。`, incomplete: true };
      }
      const parsed = Number(trimmed);
      if (!Number.isFinite(parsed)) {
        return { items: null, error: `第 ${index + 1} 项请输入有限数字值。`, incomplete: true };
      }
      value = parsed;
    }
    const token = `${typeof value}:${String(value)}`;
    if (seen.has(token)) {
      return { items: null, error: `第 ${index + 1} 项的值与其他选项重复。` };
    }
    seen.add(token);
    items.push({ label: row.label, value, ...(row.disabled ? { disabled: true } : {}) });
  }
  return { items, error: '' };
}

function nextStringOption(rows: readonly ChoiceRowDraft[]): { label: string; value: string } {
  const values = new Set(rows.filter(row => row.kind === 'string').map(row => row.text));
  let index = rows.length + 1;
  while (values.has(`option-${index}`)) index++;
  return { label: `选项 ${index}`, value: `option-${index}` };
}

function nextNumberValue(rows: readonly ChoiceRowDraft[]): string {
  const used = new Set(rows.filter(row => row.kind === 'number').map(row => Number(row.text.trim())).filter(Number.isFinite));
  let candidate = 1;
  while (used.has(candidate)) candidate++;
  return String(candidate);
}

function nextBooleanValue(rows: readonly ChoiceRowDraft[], excludeId: string): boolean {
  const used = new Set(rows.filter(row => row.id !== excludeId && row.kind === 'boolean').map(row => row.boolValue));
  return !used.has(true);
}

const allowedImportKeys = new Set(['label', 'value', 'disabled']);
const importPlaceholder = `[
  { "label": "上海", "value": "shanghai" },
  { "label": "杭州", "value": "hangzhou", "disabled": true }
]
或简写数组：["上海", "杭州", "北京"]`;

function isChoicePrimitive(value: unknown): value is ChoiceValue {
  return typeof value === 'string' || typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value));
}

/** 解析导入的静态选项 JSON：支持标准对象数组、简写基础值数组以及 { items: [...] } 包装。 */
function parseImportedChoices(text: string, existing: readonly ChoiceItem[], mode: 'replace' | 'append'): { items: ChoiceItem[]; error: '' } | { items: null; error: string } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (caught) {
    return { items: null, error: `JSON 语法错误：${caught instanceof Error ? caught.message : '请检查格式。'}` };
  }
  let list: unknown;
  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw !== null && typeof raw === 'object' && Object.keys(raw).length === 1 && Array.isArray((raw as { items?: unknown }).items)) {
    list = (raw as { items: unknown[] }).items;
  } else {
    return { items: null, error: '请输入 JSON 数组（例如 ["选项A", "选项B"] 或 [{ "label": "选项A", "value": "a" }]）。' };
  }
  const imported: ChoiceItem[] = [];
  const seen = new Set<string>();
  if (mode === 'append') {
    for (const item of existing) seen.add(`${typeof item.value}:${String(item.value)}`);
  }
  const source = list as unknown[];
  for (let index = 0; index < source.length; index++) {
    const entry = source[index];
    let item: ChoiceItem;
    if (isChoicePrimitive(entry)) {
      item = { label: String(entry), value: entry };
    } else if (entry !== null && typeof entry === 'object' && !Array.isArray(entry)) {
      const record = entry as Record<string, unknown>;
      for (const key of Object.keys(record)) {
        if (!allowedImportKeys.has(key)) {
          return { items: null, error: `第 ${index + 1} 项包含不支持的属性 "${key}"（仅支持 label、value、disabled）。` };
        }
      }
      if (typeof record.label !== 'string') {
        return { items: null, error: `第 ${index + 1} 项缺少字符串类型的 label。` };
      }
      if (!isChoicePrimitive(record.value)) {
        return { items: null, error: `第 ${index + 1} 项的 value 仅支持文本、有限数字或布尔值（不能为 null 或对象）。` };
      }
      if (record.disabled !== undefined && typeof record.disabled !== 'boolean') {
        return { items: null, error: `第 ${index + 1} 项的 disabled 必须为布尔值。` };
      }
      item = { label: record.label, value: record.value, ...(record.disabled ? { disabled: true } : {}) };
    } else {
      return { items: null, error: `第 ${index + 1} 项格式无效，请使用 { "label", "value" } 或文本/数字/布尔值。` };
    }
    const token = `${typeof item.value}:${String(item.value)}`;
    if (seen.has(token)) {
      return { items: null, error: mode === 'append' ? `第 ${index + 1} 项的值与已有选项或本次导入项重复。` : `第 ${index + 1} 项的值与其他选项重复。` };
    }
    seen.add(token);
    imported.push(item);
  }
  return { items: mode === 'append' ? [...existing, ...imported] : imported, error: '' };
}

function ChoicesImportBody({ currentItems, onApply, onCancel }: {
  currentItems: readonly ChoiceItem[];
  onApply(items: ChoiceItem[]): boolean;
  onCancel(): void;
}) {
  const id = useId();
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'replace' | 'append'>('replace');
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const readVersion = useRef(0);

  async function readFile(file: File | undefined) {
    const version = ++readVersion.current;
    setError('');
    setReading(false);
    if (!file) return;
    setReading(true);
    try {
      const content = await file.text();
      if (version === readVersion.current) setText(content);
    } catch {
      if (version === readVersion.current) setError('无法读取文件，请重新选择或直接粘贴 JSON 文本。');
    } finally {
      if (version === readVersion.current) setReading(false);
    }
  }

  function submit() {
    const parsed = parseImportedChoices(text, currentItems, mode);
    if (parsed.items === null) {
      setError(parsed.error);
      return;
    }
    const accepted = onApply(parsed.items);
    if (accepted) onCancel();
    else setError('导入未生效，请检查选项配置或查看下方诊断。');
  }

  return <>
    <DialogHeader>
      <DialogTitle>导入静态选项 JSON</DialogTitle>
      <DialogDescription>支持粘贴文本或上传 .json 文件，兼容标准对象数组及文本 / 数字 / 布尔简写数组；导入后可一键撤销。</DialogDescription>
    </DialogHeader>
    <div className="formbraid-designer-dialog-body">
      <label className="formbraid-designer-property" htmlFor={`${id}-file`}>
        <span className="formbraid-designer-property-label">选择 JSON 文件</span>
        <Input id={`${id}-file`} type="file" accept=".json,application/json" onChange={event => { void readFile(event.target.files?.[0]); }} />
      </label>
      <div className="formbraid-designer-choice-import-bar">
        <div className="formbraid-designer-segmented" role="radiogroup" aria-label="导入方式">
          <button type="button" role="radio" aria-checked={mode === 'replace'} data-active={mode === 'replace' || undefined}
            className="formbraid-designer-segmented-item" onClick={() => { setMode('replace'); setError(''); }}>替换当前选项</button>
          <button type="button" role="radio" aria-checked={mode === 'append'} data-active={mode === 'append' || undefined}
            className="formbraid-designer-segmented-item" onClick={() => { setMode('append'); setError(''); }}>追加到末尾</button>
        </div>
        {currentItems.length > 0 && <Button variant="outline" size="sm" onClick={() => { setText(JSON.stringify(currentItems, null, 2)); setError(''); }}>载入当前选项</Button>}
      </div>
      <Textarea aria-label="静态选项 JSON" value={text} rows={10} spellCheck={false} placeholder={importPlaceholder}
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined}
        onChange={event => { ++readVersion.current; setReading(false); setText(event.target.value); setError(''); }} />
      {reading && <p className="formbraid-designer-note" role="status">正在读取文件…</p>}
      {error && <p id={`${id}-error`} role="alert" className="formbraid-designer-property-error">{error}</p>}
    </div>
    <DialogFooter>
      <Button variant="outline" onClick={onCancel}>取消</Button>
      <Button disabled={reading || !text.trim()} onClick={submit}>确认导入</Button>
    </DialogFooter>
  </>;
}

export interface ChoicesEditorProps {
  items: readonly ChoiceItem[] | undefined;
  mergePrefix: string;
  onChange(items: ChoiceItem[], mergeKey?: string): boolean;
}

/** 静态选项可视化编辑，保留文本 / 数字 / 布尔类型区分与禁用状态。 */
export function ChoicesEditor({ items, mergePrefix, onChange }: ChoicesEditorProps) {
  const id = useId();
  const sequence = useRef(0);
  const nextId = () => `choice-${++sequence.current}`;
  const serialized = JSON.stringify(items ?? []);
  const echo = useRef<string | null>(null);
  const composing = useRef(false);
  const [rows, setRows] = useState<ChoiceRowDraft[]>(() => (items ?? []).map(item => toDraft(item, nextId())));
  const [error, setError] = useState('');
  const [importOpen, setImportOpen] = useState(false);

  useEffect(() => {
    if (echo.current !== serialized) {
      setRows((items ?? []).map(item => toDraft(item, nextId())));
    }
    echo.current = null;
    setError('');
  }, [serialized]);

  function commit(nextRows: ChoiceRowDraft[], mergeKey?: string, reportIncomplete = false) {
    const parsed = parseDrafts(nextRows);
    if (parsed.items === null) {
      setError(parsed.incomplete && !reportIncomplete ? '' : parsed.error);
      return;
    }
    const nextSerialized = JSON.stringify(parsed.items);
    echo.current = nextSerialized;
    const accepted = onChange(parsed.items, mergeKey);
    if (!accepted) echo.current = null;
    setError(accepted ? '' : '未生效，请查看下方诊断。');
  }

  function updateRow(rowId: string, edit: (row: ChoiceRowDraft) => ChoiceRowDraft, mergeKey?: string, immediate = true) {
    const nextRows = rows.map(row => row.id === rowId ? edit(row) : row);
    setRows(nextRows);
    if (immediate) commit(nextRows, mergeKey);
  }

  function switchKind(row: ChoiceRowDraft, nextKind: ValueKind) {
    if (row.kind === nextKind) return;
    let text = row.text;
    let boolValue = row.boolValue;
    if (nextKind === 'string') {
      text = row.kind === 'boolean' ? String(row.boolValue) : row.text || nextStringOption(rows).value;
    } else if (nextKind === 'number') {
      const parsed = Number(row.text.trim());
      text = row.kind === 'string' && row.text.trim() !== '' && Number.isFinite(parsed) ? String(parsed) : nextNumberValue(rows);
    } else {
      boolValue = row.kind === 'string' && (row.text === 'true' || row.text === 'false')
        ? row.text === 'true'
        : nextBooleanValue(rows, row.id);
    }
    updateRow(row.id, current => ({ ...current, kind: nextKind, text, boolValue }));
  }

  function moveRow(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= rows.length) return;
    const nextRows = [...rows];
    const [moved] = nextRows.splice(index, 1);
    nextRows.splice(target, 0, moved!);
    setRows(nextRows);
    commit(nextRows);
  }

  function removeRow(index: number) {
    const nextRows = rows.filter((_, current) => current !== index);
    setRows(nextRows);
    commit(nextRows);
  }

  function addRow() {
    const created = nextStringOption(rows);
    const nextRows = [...rows, { id: nextId(), label: created.label, kind: 'string' as const, text: created.value, boolValue: false, disabled: false }];
    setRows(nextRows);
    commit(nextRows);
  }

  function applyImported(nextItems: ChoiceItem[]): boolean {
    const nextSerialized = JSON.stringify(nextItems);
    echo.current = nextSerialized;
    const accepted = onChange(nextItems);
    if (!accepted) {
      echo.current = null;
      return false;
    }
    setRows(nextItems.map(item => toDraft(item, nextId())));
    setError('');
    return true;
  }

  return <div className="formbraid-designer-property" role="group" aria-labelledby={`${id}-label`}>
    <div className="formbraid-designer-property-header">
      <span id={`${id}-label`} className="formbraid-designer-property-label">静态选项</span>
      <div className="formbraid-designer-property-actions">
        <Button variant="ghost" size="xs" className="formbraid-designer-property-action" onClick={() => setImportOpen(true)}><Upload aria-hidden="true" />导入 JSON</Button>
        <Button variant="ghost" size="xs" className="formbraid-designer-property-action" onClick={addRow}><Plus aria-hidden="true" />添加选项</Button>
      </div>
    </div>
    {rows.length === 0 && <p className="formbraid-designer-note">暂无选项，可点击右上角添加或导入 JSON。</p>}
    <div className="formbraid-designer-choice-list">
      {rows.map((row, index) => <div key={row.id} className="formbraid-designer-choice-card">
        <div className="formbraid-designer-choice-row">
          <Input aria-label={`选项 ${index + 1} 文本`} placeholder="选项文案" value={row.label}
            onChange={event => updateRow(row.id, current => ({ ...current, label: event.target.value }), `${mergePrefix}:choice:${row.id}:label`, !composing.current)}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={event => { composing.current = false; updateRow(row.id, current => ({ ...current, label: event.currentTarget.value }), `${mergePrefix}:choice:${row.id}:label`, true); }}
            onBlur={() => { if (!composing.current) commit(rows, `${mergePrefix}:choice:${row.id}:label`, true); }} />
          <div className="formbraid-designer-choice-actions">
            <Button variant="ghost" size="icon-xs" aria-label={`上移选项 ${index + 1}`} title="上移" disabled={index === 0} onClick={() => moveRow(index, -1)}><ArrowUp aria-hidden="true" /></Button>
            <Button variant="ghost" size="icon-xs" aria-label={`下移选项 ${index + 1}`} title="下移" disabled={index === rows.length - 1} onClick={() => moveRow(index, 1)}><ArrowDown aria-hidden="true" /></Button>
            <Button variant="ghost" size="icon-xs" aria-label={`删除选项 ${index + 1}`} title="删除" onClick={() => removeRow(index)}><Trash2 aria-hidden="true" /></Button>
          </div>
        </div>
        <div className="formbraid-designer-choice-row">
          <Select items={[...valueKinds]} value={row.kind} onValueChange={value => { if (value === 'string' || value === 'number' || value === 'boolean') switchKind(row, value); }}>
            <SelectTrigger size="sm" className="formbraid-designer-choice-kind" aria-label={`选项 ${index + 1} 值类型`}><SelectValue /></SelectTrigger>
            <SelectContent>{valueKinds.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
          </Select>
          {row.kind === 'boolean' ? (
            <Select items={[...boolOptions]} value={row.boolValue ? 'true' : 'false'} onValueChange={value => updateRow(row.id, current => ({ ...current, boolValue: value === 'true' }))}>
              <SelectTrigger size="sm" className="formbraid-designer-choice-value" aria-label={`选项 ${index + 1} 值`}><SelectValue /></SelectTrigger>
              <SelectContent>{boolOptions.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
            </Select>
          ) : (
            <Input className="formbraid-designer-choice-value" aria-label={`选项 ${index + 1} 值`}
              placeholder={row.kind === 'number' ? '数字值' : '选项值'}
              inputMode={row.kind === 'number' ? 'decimal' : undefined}
              value={row.text}
              onChange={event => updateRow(row.id, current => ({ ...current, text: event.target.value }), `${mergePrefix}:choice:${row.id}:value`, !composing.current)}
              onCompositionStart={() => { composing.current = true; }}
              onCompositionEnd={event => { composing.current = false; updateRow(row.id, current => ({ ...current, text: event.currentTarget.value }), `${mergePrefix}:choice:${row.id}:value`, true); }}
              onBlur={() => { if (!composing.current) commit(rows, `${mergePrefix}:choice:${row.id}:value`, true); }} />
          )}
          <label className="formbraid-designer-choice-flag">
            <Checkbox checked={row.disabled} aria-label={`禁用选项 ${index + 1}`} onCheckedChange={checked => updateRow(row.id, current => ({ ...current, disabled: checked === true }))} />
            <span>禁用</span>
          </label>
        </div>
      </div>)}
    </div>
    {error && <p role="alert" className="formbraid-designer-property-error">{error}</p>}
    <Dialog open={importOpen} onOpenChange={setImportOpen}>
      <DialogContent className="formbraid-designer-workflow-dialog formbraid-designer-schema-dialog">
        {importOpen && <ChoicesImportBody currentItems={items ?? []} onApply={applyImported} onCancel={() => setImportOpen(false)} />}
      </DialogContent>
    </Dialog>
  </div>;
}
