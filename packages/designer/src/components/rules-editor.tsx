import { useId, useMemo, useState } from 'react';
import type { Diagnostic, FieldNode, FormRule, JsonPrimitive, RuleEffect } from '@myformbraid/core';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Button, Checkbox, Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@myformbraid/renderer/ui';
import type { DesignerController } from '../state/use-designer';
import { nodeTitle } from '../state/catalog';
import { designerError } from '../state/schema';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Diagnostics } from './diagnostics';
import { PropertyRow } from './property-layout';

type Operator = FormRule['when']['operator'];
type ValueKind = 'string' | 'number' | 'boolean' | 'null';
type EffectState = 'unset' | 'true' | 'false';

interface EffectDraft {
  visible: EffectState;
  required: EffectState;
  readOnly: EffectState;
}

interface RuleDraft {
  id: string;
  fieldId: string;
  operator: Operator;
  valueKind: ValueKind;
  valueText: string;
  boolValue: boolean;
  targets: string[];
  thenEffect: EffectDraft;
  elseEffect: EffectDraft;
}

const numberPattern = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/i;
const operators = [
  { label: '等于', value: 'equals' },
  { label: '不等于', value: 'notEquals' },
  { label: '为空', value: 'isEmpty' },
] as const;
const valueKinds = [
  { label: '文本', value: 'string' },
  { label: '数字', value: 'number' },
  { label: '布尔', value: 'boolean' },
  { label: '空值', value: 'null' },
] as const;
const effectLabels: Record<keyof RuleEffect, { label: string; trueText: string; falseText: string }> = {
  visible: { label: '显示状态', trueText: '显示', falseText: '隐藏' },
  required: { label: '必填状态', trueText: '必填', falseText: '非必填' },
  readOnly: { label: '只读状态', trueText: '只读', falseText: '可编辑' },
};

function rootFieldNodes(designer: DesignerController): FieldNode[] {
  const result: FieldNode[] = [];
  for (const entry of designer.index.values()) {
    if (entry.scopeId === null && entry.node.kind === 'field') result.push(entry.node);
  }
  return result;
}

function fieldLabel(node: FieldNode | undefined, designer: DesignerController, fallbackId: string): string {
  return node ? nodeTitle(node, designer.catalog) : fallbackId;
}

function formatPrimitive(value: JsonPrimitive, field?: FieldNode): string {
  if (value === null) return '空值';
  if (field && 'choices' in field) {
    const matched = field.choices?.items.find(item => Object.is(item.value, value));
    if (matched) return matched.label;
  }
  if (typeof value === 'boolean') return field?.component === 'toggle' ? (value ? '开启' : '关闭') : String(value);
  return String(value);
}

function effectTags(effect: RuleEffect | undefined): string[] {
  if (!effect) return [];
  const parts: string[] = [];
  if (effect.visible !== undefined) parts.push(effect.visible ? '显示' : '隐藏');
  if (effect.required !== undefined) parts.push(effect.required ? '必填' : '非必填');
  if (effect.readOnly !== undefined) parts.push(effect.readOnly ? '只读' : '可编辑');
  return parts;
}

function toEffectDraft(effect: RuleEffect | undefined): EffectDraft {
  const encode = (value: boolean | undefined): EffectState => value === undefined ? 'unset' : value ? 'true' : 'false';
  return { visible: encode(effect?.visible), required: encode(effect?.required), readOnly: encode(effect?.readOnly) };
}

function fromEffectDraft(draft: EffectDraft): RuleEffect {
  const result: RuleEffect = {};
  if (draft.visible !== 'unset') result.visible = draft.visible === 'true';
  if (draft.required !== 'unset') result.required = draft.required === 'true';
  if (draft.readOnly !== 'unset') result.readOnly = draft.readOnly === 'true';
  return result;
}

function valueStateForField(field: FieldNode | undefined, value?: JsonPrimitive): Pick<RuleDraft, 'valueKind' | 'valueText' | 'boolValue'> {
  if (value !== undefined) {
    if (value === null) return { valueKind: 'null', valueText: '', boolValue: false };
    if (typeof value === 'boolean') return { valueKind: 'boolean', valueText: '', boolValue: value };
    if (typeof value === 'number') return { valueKind: 'number', valueText: String(value), boolValue: false };
    return { valueKind: 'string', valueText: value, boolValue: false };
  }
  if (field?.component === 'toggle') return { valueKind: 'boolean', valueText: '', boolValue: true };
  if (field?.component === 'number-input') return { valueKind: 'number', valueText: '0', boolValue: false };
  if (field && 'choices' in field && field.choices?.items.length) {
    return valueStateForField(undefined, field.choices.items[0]!.value);
  }
  return { valueKind: 'string', valueText: '', boolValue: false };
}

function nextRuleId(rules: readonly FormRule[]): string {
  const occupied = new Set(rules.map(rule => rule.id));
  let index = rules.length + 1;
  while (occupied.has(`rule_${index}`)) index++;
  return `rule_${index}`;
}

function createInitialDraft(rule: FormRule | null, rootFields: readonly FieldNode[], existingRules: readonly FormRule[]): RuleDraft {
  if (rule) {
    const field = rootFields.find(item => item.id === rule.when.fieldId);
    const primitive = rule.when.operator === 'isEmpty' ? undefined : rule.when.value;
    return {
      id: rule.id,
      fieldId: rule.when.fieldId,
      operator: rule.when.operator,
      ...valueStateForField(field, primitive),
      targets: [...rule.targets],
      thenEffect: toEffectDraft(rule.then),
      elseEffect: toEffectDraft(rule.else),
    };
  }
  const source = rootFields[0];
  const target = rootFields.find(item => item.id !== source?.id) ?? source;
  return {
    id: nextRuleId(existingRules),
    fieldId: source?.id ?? '',
    operator: 'equals',
    ...valueStateForField(source),
    targets: target ? [target.id] : [],
    thenEffect: { visible: 'true', required: 'unset', readOnly: 'unset' },
    elseEffect: { visible: 'false', required: 'unset', readOnly: 'unset' },
  };
}

function EffectSection({ title, unsetLabel, value, onChange }: {
  title: string;
  unsetLabel: string;
  value: EffectDraft;
  onChange(next: EffectDraft): void;
}) {
  const id = useId();
  return <div className="formbraid-designer-rule-block">
    <h4 className="formbraid-designer-property-heading">{title}</h4>
    <div className="formbraid-designer-rule-effects">
      {(['visible', 'required', 'readOnly'] as const).map(key => {
        const meta = effectLabels[key];
        const items = [
          { label: unsetLabel, value: 'unset' },
          { label: meta.trueText, value: 'true' },
          { label: meta.falseText, value: 'false' },
        ];
        return <PropertyRow key={key} label={meta.label} htmlFor={`${id}-${key}`} inline>
          <Select items={items} value={value[key]} onValueChange={next => {
            if (next === 'unset' || next === 'true' || next === 'false') onChange({ ...value, [key]: next });
          }}>
            <SelectTrigger id={`${id}-${key}`} size="sm"><SelectValue /></SelectTrigger>
            <SelectContent>{items.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
          </Select>
        </PropertyRow>;
      })}
    </div>
  </div>;
}

function RuleDialogBody({ designer, rootFields, editingIndex, initialRule, onSaved, onCancel }: {
  designer: DesignerController;
  rootFields: readonly FieldNode[];
  editingIndex: number | null;
  initialRule: FormRule | null;
  onSaved(): void;
  onCancel(): void;
}) {
  const id = useId();
  const existingRules = designer.schema?.rules ?? [];
  const [draft, setDraft] = useState<RuleDraft>(() => createInitialDraft(initialRule, rootFields, existingRules));
  const [errors, setErrors] = useState<Diagnostic[]>([]);
  const fieldItems = useMemo(() => rootFields.map(node => ({
    label: `${nodeTitle(node, designer.catalog)} (${node.id})`,
    value: node.id,
  })), [rootFields, designer.catalog]);
  const sourceField = rootFields.find(node => node.id === draft.fieldId);
  const occupiedProps = useMemo(() => {
    const map = new Map<string, Set<keyof RuleEffect>>();
    existingRules.forEach((rule, index) => {
      if (index === editingIndex) return;
      const props = new Set<keyof RuleEffect>();
      for (const branch of [rule.then, rule.else]) {
        if (!branch) continue;
        for (const key of ['visible', 'required', 'readOnly'] as const) {
          if (branch[key] !== undefined) props.add(key);
        }
      }
      for (const target of rule.targets) {
        const current = map.get(target) ?? new Set<keyof RuleEffect>();
        for (const key of props) current.add(key);
        map.set(target, current);
      }
    });
    return map;
  }, [existingRules, editingIndex]);

  const staticChoices = sourceField && 'choices' in sourceField && sourceField.choices?.items.length ? sourceField.choices.items : null;
  const currentPrimitive: JsonPrimitive | undefined = draft.valueKind === 'null' ? null
    : draft.valueKind === 'boolean' ? draft.boolValue
      : draft.valueKind === 'number' ? (draft.valueText.trim() !== '' && numberPattern.test(draft.valueText.trim()) ? Number(draft.valueText.trim()) : undefined)
        : draft.valueText;
  const choiceMatches = staticChoices ? staticChoices.findIndex(item => Object.is(item.value, currentPrimitive)) : -1;
  const useStaticChoiceSelect = staticChoices !== null && (currentPrimitive === null || choiceMatches >= 0);

  function save() {
    let when: FormRule['when'];
    if (draft.operator === 'isEmpty') {
      when = { fieldId: draft.fieldId, operator: 'isEmpty' };
    } else {
      let value: JsonPrimitive;
      if (draft.valueKind === 'null') value = null;
      else if (draft.valueKind === 'boolean') value = draft.boolValue;
      else if (draft.valueKind === 'number') {
        const trimmed = draft.valueText.trim();
        if (!trimmed || !numberPattern.test(trimmed) || !Number.isFinite(Number(trimmed))) {
          setErrors([designerError('请输入有效的数字比较值。', ['when', 'value'])]);
          return;
        }
        value = Number(trimmed);
      } else value = draft.valueText;
      when = { fieldId: draft.fieldId, operator: draft.operator, value };
    }
    const thenEffect = fromEffectDraft(draft.thenEffect);
    const elseEffect = fromEffectDraft(draft.elseEffect);
    const rule: FormRule = {
      id: draft.id,
      when,
      targets: draft.targets,
      then: thenEffect,
      ...(Object.keys(elseEffect).length ? { else: elseEffect } : {}),
    };
    const result = designer.updateRules(rules => editingIndex === null
      ? [...rules, rule]
      : rules.map((current, index) => index === editingIndex ? rule : current));
    if (result.ok) {
      setErrors([]);
      onSaved();
    } else {
      setErrors(result.errors);
    }
  }

  return <>
    <DialogHeader>
      <DialogTitle>{editingIndex === null ? '新增联动规则' : '编辑联动规则'}</DialogTitle>
      <DialogDescription>根据根级字段的当前值控制目标根级字段的显隐、必填或只读状态；隐藏字段仍保留业务值。</DialogDescription>
    </DialogHeader>
    <div className="formbraid-designer-dialog-body">
      <div className="formbraid-designer-rule-block">
        <h4 className="formbraid-designer-property-heading">触发条件</h4>
        <PropertyRow label="条件字段" htmlFor={`${id}-source`} inline>
          <Select items={fieldItems} value={draft.fieldId} onValueChange={next => {
            if (typeof next !== 'string') return;
            const nextField = rootFields.find(item => item.id === next);
            setErrors([]);
            setDraft(current => ({ ...current, fieldId: next, ...valueStateForField(nextField) }));
          }}>
            <SelectTrigger id={`${id}-source`} size="sm"><SelectValue placeholder="请选择条件字段" /></SelectTrigger>
            <SelectContent>{fieldItems.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
          </Select>
        </PropertyRow>
        <PropertyRow label="比较方式" htmlFor={`${id}-operator`} inline>
          <Select items={[...operators]} value={draft.operator} onValueChange={next => {
            if (next === 'equals' || next === 'notEquals' || next === 'isEmpty') {
              setErrors([]);
              setDraft(current => ({ ...current, operator: next }));
            }
          }}>
            <SelectTrigger id={`${id}-operator`} size="sm"><SelectValue /></SelectTrigger>
            <SelectContent>{operators.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
          </Select>
        </PropertyRow>
        {draft.operator !== 'isEmpty' && (
          useStaticChoiceSelect && staticChoices ? (
            <PropertyRow label="比较值" htmlFor={`${id}-choice-value`} inline>
              <Select
                items={[{ label: '空值 (null)', value: 'null' }, ...staticChoices.map((item, index) => ({ label: item.label, value: `opt-${index}` }))]}
                value={currentPrimitive === null ? 'null' : `opt-${choiceMatches}`}
                onValueChange={next => {
                  setErrors([]);
                  if (next === 'null') {
                    setDraft(current => ({ ...current, valueKind: 'null', valueText: '', boolValue: false }));
                  } else if (typeof next === 'string' && next.startsWith('opt-')) {
                    const option = staticChoices[Number(next.slice(4))];
                    if (option) setDraft(current => ({ ...current, ...valueStateForField(undefined, option.value) }));
                  }
                }}>
                <SelectTrigger id={`${id}-choice-value`} size="sm"><SelectValue placeholder="请选择比较值" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="null">空值 (null)</SelectItem>
                  {staticChoices.map((item, index) => <SelectItem key={index} value={`opt-${index}`}>{item.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </PropertyRow>
          ) : sourceField?.component === 'toggle' ? (
            <PropertyRow label="比较值" htmlFor={`${id}-toggle-value`} inline>
              <Select
                items={[{ label: '开启 (true)', value: 'true' }, { label: '关闭 (false)', value: 'false' }, { label: '空值 (null)', value: 'null' }]}
                value={draft.valueKind === 'null' ? 'null' : draft.boolValue ? 'true' : 'false'}
                onValueChange={next => {
                  setErrors([]);
                  if (next === 'null') setDraft(current => ({ ...current, valueKind: 'null', valueText: '', boolValue: false }));
                  else setDraft(current => ({ ...current, valueKind: 'boolean', valueText: '', boolValue: next === 'true' }));
                }}>
                <SelectTrigger id={`${id}-toggle-value`} size="sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="true">开启 (true)</SelectItem>
                  <SelectItem value="false">关闭 (false)</SelectItem>
                  <SelectItem value="null">空值 (null)</SelectItem>
                </SelectContent>
              </Select>
            </PropertyRow>
          ) : sourceField?.component === 'date-picker' && (draft.valueKind === 'string' || draft.valueKind === 'null') ? (
            <PropertyRow label="比较日期" htmlFor={`${id}-date-value`} inline>
              <Input id={`${id}-date-value`} type="date" value={draft.valueKind === 'string' ? draft.valueText : ''}
                onChange={event => {
                  setErrors([]);
                  const next = event.target.value;
                  setDraft(current => next ? { ...current, valueKind: 'string', valueText: next } : { ...current, valueKind: 'null', valueText: '' });
                }} />
            </PropertyRow>
          ) : (
            <>
              <PropertyRow label="值类型" htmlFor={`${id}-value-kind`} inline>
                <Select items={[...valueKinds]} value={draft.valueKind} onValueChange={next => {
                  if (next === 'string' || next === 'number' || next === 'boolean' || next === 'null') {
                    setErrors([]);
                    setDraft(current => ({ ...current, valueKind: next, valueText: next === 'number' && !current.valueText ? '0' : current.valueText }));
                  }
                }}>
                  <SelectTrigger id={`${id}-value-kind`} size="sm"><SelectValue /></SelectTrigger>
                  <SelectContent>{valueKinds.map(item => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}</SelectContent>
                </Select>
              </PropertyRow>
              {draft.valueKind === 'boolean' && (
                <PropertyRow label="比较值" htmlFor={`${id}-bool-value`} inline>
                  <Select items={[{ label: 'true', value: 'true' }, { label: 'false', value: 'false' }]} value={draft.boolValue ? 'true' : 'false'}
                    onValueChange={next => { setErrors([]); setDraft(current => ({ ...current, boolValue: next === 'true' })); }}>
                    <SelectTrigger id={`${id}-bool-value`} size="sm"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="true">true</SelectItem><SelectItem value="false">false</SelectItem></SelectContent>
                  </Select>
                </PropertyRow>
              )}
              {(draft.valueKind === 'string' || draft.valueKind === 'number') && (
                <PropertyRow label="比较值" htmlFor={`${id}-text-value`} inline>
                  <Input id={`${id}-text-value`} inputMode={draft.valueKind === 'number' ? 'decimal' : undefined}
                    placeholder={draft.valueKind === 'number' ? '输入数字' : '输入比较文本'}
                    value={draft.valueText}
                    onChange={event => { setErrors([]); setDraft(current => ({ ...current, valueText: event.target.value })); }} />
                </PropertyRow>
              )}
            </>
          )
        )}
      </div>

      <div className="formbraid-designer-rule-block">
        <h4 className="formbraid-designer-property-heading">目标字段</h4>
        <div className="formbraid-designer-rule-targets" role="group" aria-label="联动目标字段">
          {rootFields.map(field => {
            const checked = draft.targets.includes(field.id);
            const used = occupiedProps.get(field.id);
            const usedLabel = used?.size ? [...used].map(key => effectLabels[key].label.slice(0, 2)).join('/') : '';
            return <label key={field.id} className="formbraid-designer-choice">
              <Checkbox checked={checked} onCheckedChange={next => {
                setErrors([]);
                setDraft(current => ({
                  ...current,
                  targets: next === true
                    ? (current.targets.includes(field.id) ? current.targets : [...current.targets, field.id])
                    : current.targets.filter(item => item !== field.id),
                }));
              }} />
              <span>{nodeTitle(field, designer.catalog)}</span>
              <span className="formbraid-designer-note">({field.id}{usedLabel ? ` · 已有${usedLabel}规则` : ''})</span>
            </label>;
          })}
        </div>
      </div>

      <div className="formbraid-designer-rule-branches">
        <EffectSection title="满足条件时" unsetLabel="不控制" value={draft.thenEffect} onChange={thenEffect => { setErrors([]); setDraft(current => ({ ...current, thenEffect })); }} />
        <EffectSection title="不满足条件时（可选）" unsetLabel="恢复默认" value={draft.elseEffect} onChange={elseEffect => { setErrors([]); setDraft(current => ({ ...current, elseEffect })); }} />
      </div>
      <Diagnostics errors={errors} />
    </div>
    <DialogFooter>
      <Button variant="outline" onClick={onCancel}>取消</Button>
      <Button onClick={save}>保存规则</Button>
    </DialogFooter>
  </>;
}

/** 表单属性中的联动规则列表与可视化弹窗编辑器。 */
export function RulesSection({ designer }: { designer: DesignerController }) {
  const id = useId();
  const rules = designer.schema?.rules ?? [];
  const rootFields = useMemo(() => rootFieldNodes(designer), [designer.index]);
  const [open, setOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  function openNew() {
    setEditingIndex(null);
    setOpen(true);
  }
  function openEdit(index: number) {
    setEditingIndex(index);
    setOpen(true);
  }
  function remove(index: number) {
    designer.updateRules(current => current.filter((_, itemIndex) => itemIndex !== index));
  }

  return <section className="formbraid-designer-property-section" aria-labelledby={id}>
    <div className="formbraid-designer-property-header">
      <h3 id={id} className="formbraid-designer-property-heading">联动规则{rules.length ? ` (${rules.length})` : ''}</h3>
      <Button variant="ghost" size="xs" className="formbraid-designer-property-action" disabled={rootFields.length === 0} onClick={openNew}><Plus aria-hidden="true" />新增联动规则</Button>
    </div>
    <div className="formbraid-designer-stack">
      {rootFields.length === 0 ? (
        <p className="formbraid-designer-note">添加根级字段后可配置联动规则；暂不支持子表单行内联动。</p>
      ) : rules.length === 0 ? (
        <p className="formbraid-designer-note">暂无联动规则，可控制根级字段的显隐、必填与只读。</p>
      ) : (
        <div className="formbraid-designer-rule-list">
          {rules.map((rule, index) => {
            const source = rootFields.find(item => item.id === rule.when.fieldId);
            const sourceName = fieldLabel(source, designer, rule.when.fieldId);
            const conditionText = rule.when.operator === 'isEmpty'
              ? `当「${sourceName}」为空`
              : `当「${sourceName}」${rule.when.operator === 'equals' ? '等于' : '不等于'}「${formatPrimitive(rule.when.value, source)}」`;
            const targetNames = rule.targets.map(targetId => fieldLabel(rootFields.find(item => item.id === targetId), designer, targetId)).join('、');
            const thenTags = effectTags(rule.then);
            const elseTags = effectTags(rule.else);
            return <div key={rule.id} className="formbraid-designer-rule-card">
              <div className="formbraid-designer-rule-head">
                <span className="formbraid-designer-type-badge">规则 {index + 1}</span>
                <div className="formbraid-designer-choice-actions">
                  <Button variant="ghost" size="icon-xs" aria-label={`编辑规则 ${rule.id}`} title="编辑规则" onClick={() => openEdit(index)}><Pencil aria-hidden="true" /></Button>
                  <Button variant="ghost" size="icon-xs" aria-label={`删除规则 ${rule.id}`} title="删除规则" onClick={() => remove(index)}><Trash2 aria-hidden="true" /></Button>
                </div>
              </div>
              <p className="formbraid-designer-rule-title">{conditionText}</p>
              <div className="formbraid-designer-rule-effect-row">
                <span className="formbraid-designer-note">「{targetNames}」</span>
                {thenTags.map(tag => <span key={`t-${tag}`} className="formbraid-designer-rule-tag">{tag}</span>)}
                {elseTags.length > 0 && <>
                  <span className="formbraid-designer-note">否则</span>
                  {elseTags.map(tag => <span key={`e-${tag}`} className="formbraid-designer-rule-tag formbraid-designer-rule-tag-muted">{tag}</span>)}
                </>}
              </div>
            </div>;
          })}
        </div>
      )}
    </div>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="formbraid-designer-workflow-dialog formbraid-designer-rule-dialog">
        {open && <RuleDialogBody
          key={editingIndex === null ? 'new' : rules[editingIndex]?.id ?? editingIndex}
          designer={designer}
          rootFields={rootFields}
          editingIndex={editingIndex}
          initialRule={editingIndex === null ? null : rules[editingIndex] ?? null}
          onSaved={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />}
      </DialogContent>
    </Dialog>
  </section>;
}
