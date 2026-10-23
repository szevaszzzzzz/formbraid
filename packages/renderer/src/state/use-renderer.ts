import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { evaluateRules } from '@formbraid/core';
import type { DataPath, Device, Diagnostic, JsonObject, JsonValue, ValueValidationResult } from '@formbraid/core';
import type { FormRendererHandle, FormRendererProps, ValuesChange } from '../types/renderer';
import type { RendererField, RendererInstance, RendererRepeater } from '../types/instance';
import { rendererError } from '../shared/diagnostics';
import { sameValue, snapshot } from '../shared/json';
import { currentFields, fromFormValues, readValue, repeaterRows, rowIds, toFormValues, writeValue } from './form-values';
import { fieldError, repeaterError } from './errors';
import { editRows } from './repeater-values';
import type { RowEdit } from './repeater-values';
import { resolveNodeState } from './node-state';

/** 只检查自有数据属性，不执行未经验证的补丁访问器。 */
function patchesArray(input: unknown, path: string[]): boolean {
  try {
    let value = input;
    for (const key of path) {
      if (value === null || typeof value !== 'object') return false;
      const descriptor = Object.getOwnPropertyDescriptor(value, key);
      if (!descriptor || !Object.hasOwn(descriptor, 'value')) return false;
      value = descriptor.value;
    }
    return Array.isArray(value);
  } catch { return false; }
}

export function useRenderer(instance: RendererInstance, props: FormRendererProps, device: Device) {
  const { context } = instance;
  const [initial] = useState(() => toFormValues(context.getInitialValues(), instance));
  const form = useForm<Record<string, unknown>>({ defaultValues: initial, shouldUnregister: false });
  // Schema 在实例内固定，订阅名称也保持稳定，避免对象值导致重复重连。
  const [watchedKeys] = useState(() => {
    const sourceIds = new Set(instance.schema.rules?.map(rule => rule.when.fieldId));
    return [...instance.repeaters.map(entry => entry.key), ...[...instance.fieldById.values()].filter(field => sourceIds.has(field.node.id)).map(field => field.key)];
  });
  const structure = useWatch({ control: form.control, name: watchedKeys, exact: true, disabled: watchedKeys.length === 0 });
  const [errors, setErrors] = useState<Diagnostic[]>([]);
  const currentErrors = useRef<Diagnostic[]>([]);
  const inputs = useRef(new Map<string, HTMLElement>());
  const renderErrors = useRef(new Map<string, Diagnostic>());
  const pendingFocus = useRef<{ key: string; element?: HTMLElement } | null>(null);
  const validated = useRef(false);
  const currentOptions = useRef({ props, device });
  currentOptions.current = { props, device };

  function liveFields() {
    const encoded = form.getValues();
    const fields = currentFields(encoded, instance);
    if (!instance.schema.rules?.length) return fields;
    const effects = evaluateRules(instance.schema, fromFormValues(encoded, instance));
    return fields.map(field => {
      const effect = effects.get(field.node.id);
      return effect ? { ...field, state: resolveNodeState(field.node, field.parentState, effect) } : field;
    });
  }
  function resolveField(key: string) { return liveFields().find(field => field.key === key); }
  function getValues(): JsonObject { return fromFormValues(form.getValues(), instance); }

  function report(next: Diagnostic[]) {
    const seen = new Set<string>();
    const copied = next.filter(error => {
      const key = JSON.stringify([error.code, error.nodeId, error.path, error.message]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map(error => ({ ...error, path: [...error.path] }));
    currentErrors.current = copied;
    setErrors(copied);
    form.clearErrors();
    for (const field of liveFields()) {
      const error = copied.find(error => fieldError(error, field));
      if (error) form.setError(field.key, { type: error.code, message: error.message });
    }
  }

  function check(): ValueValidationResult {
    const result = context.validateValues(getValues(), { device: currentOptions.current.device });
    const fields = liveFields();
    const extra: Diagnostic[] = [];
    for (const [key, error] of renderErrors.current) {
      const field = fields.find(field => field.key === key);
      if (field) extra.push({ ...error, path: [...field.path] });
      else renderErrors.current.delete(key);
    }
    return extra.length ? { valid: false, values: null, errors: [...result.errors, ...extra] } : result;
  }

  function errorTargets() {
    const targets = new Set<string>();
    for (const field of liveFields()) if (currentErrors.current.some(error => fieldError(error, field))) targets.add(field.key);
    for (const entry of instance.repeaters) if (currentErrors.current.some(error => repeaterError(error, entry))) targets.add(entry.key);
    return targets;
  }

  function refresh(targets: Set<string>) {
    if (!validated.current && !currentErrors.current.length) return;
    const result = check();
    const fields = liveFields();
    report(validated.current ? result.errors : result.errors.filter(error =>
      fields.some(field => targets.has(field.key) && fieldError(error, field)) ||
      instance.repeaters.some(entry => targets.has(entry.key) && repeaterError(error, entry))));
  }

  function emit(before: JsonObject, after: JsonObject, origin: ValuesChange['origin'], candidates: DataPath[] = instance.bindings.map(entry => entry.node.binding.path)) {
    const changedPaths = candidates.filter(path => !sameValue(readValue(before, path), readValue(after, path))).map(path => [...path]);
    if (changedPaths.length) currentOptions.current.props.onValuesChange?.({ values: snapshot(after), changedPaths, origin });
  }

  function orders() { return new Map(instance.repeaters.map(entry => [entry.key, [...rowIds(form.getValues(), entry)]])); }

  function write(values: JsonObject, order = orders()) {
    const before = form.getValues();
    const next = toFormValues(values, instance, order);
    const collectionKeys = new Set(instance.repeaters.map(entry => entry.key));
    // 先准备叶子值，再发布行顺序，使新挂载控件立即读取正确值。
    for (const [key, value] of Object.entries(next)) {
      if (!collectionKeys.has(key) && !sameValue(before[key] as JsonValue | undefined, value as JsonValue)) form.setValue(key, value, { shouldDirty: true });
    }
    const removed = Object.keys(before).filter(key => !Object.hasOwn(next, key));
    if (removed.length) form.unregister(removed);
    for (const key of collectionKeys) {
      if (!sameValue(before[key] as JsonValue | undefined, next[key] as JsonValue)) form.setValue(key, next[key], { shouldDirty: true });
    }
  }

  function focusable(key: string) {
    const input = inputs.current.get(key);
    return input?.isConnected && !input.matches(':disabled, [aria-disabled="true"], [data-disabled]') ? input : undefined;
  }

  const handle: FormRendererHandle = {
    getValues,
    setValues(partialValues) {
      const replacements = instance.repeaters.filter(entry => patchesArray(partialValues, entry.node.binding.path));
      const before = getValues();
      const merged = context.mergeValues(before, partialValues);
      if (merged.values === null) return { ok: false, errors: merged.errors };
      const targets = errorTargets();
      const order = orders();
      for (const entry of replacements) order.delete(entry.key);
      write(merged.values, order);
      refresh(targets);
      emit(before, getValues(), 'hydrate');
      return { ok: true, errors: [] };
    },
    async validate() {
      validated.current = true;
      const result = check();
      report(result.errors);
      const fields = liveFields();
      const targets = instance.bindings.flatMap(binding => binding.kind === 'field' ? [binding] : [binding, ...fields.filter(field => field.path.length > binding.node.binding.path.length && binding.fields.some(template => template.node.id === field.node.id))]);
      const first = targets.find(target => target.state.visible[currentOptions.current.device] && !target.state.disabled && focusable(target.key) &&
        result.errors.some(error => target.kind === 'field' ? fieldError(error, target) : repeaterError(error, target)));
      if (first) focusable(first.key)?.focus();
      return result;
    },
    reset() {
      const before = getValues();
      form.reset(toFormValues(context.getInitialValues(), instance));
      validated.current = false;
      const active = new Set(liveFields().map(field => field.key));
      for (const key of renderErrors.current.keys()) if (!active.has(key)) renderErrors.current.delete(key);
      report([...renderErrors.current.values()]);
      emit(before, getValues(), 'reset');
    },
  };

  function blur(entry: RendererField) {
    const field = resolveField(entry.key);
    if (!field) return;
    const result = check();
    report(validated.current ? result.errors : [
      ...currentErrors.current.filter(error => !fieldError(error, field)),
      ...result.errors.filter(error => fieldError(error, field)),
    ]);
  }

  function change(entry: RendererField, value: JsonValue) {
    const field = resolveField(entry.key);
    const mode = currentOptions.current.props.mode ?? 'edit';
    if (!field || mode === 'readOnly' || field.state.readOnly || field.state.disabled || !field.state.visible[currentOptions.current.device]) return;
    const before = getValues();
    const patch = snapshot(before);
    writeValue(patch, field.path, value);
    const merged = context.mergeValues(before, patch);
    if (merged.values === null) {
      report([...currentErrors.current.filter(error => !fieldError(error, field)), ...merged.errors]);
      return;
    }
    const targets = errorTargets();
    write(merged.values);
    refresh(targets);
    emit(before, getValues(), 'user', [field.path]);
  }

  function canEdit(entry: RendererRepeater) {
    return currentOptions.current.props.mode !== 'readOnly' && !entry.state.readOnly && !entry.state.disabled && entry.state.visible[currentOptions.current.device];
  }

  function editRepeater(entry: RendererRepeater, edit: RowEdit, element?: HTMLElement) {
    if (!canEdit(entry)) return;
    const before = getValues();
    const edited = editRows(entry, readValue(before, entry.node.binding.path) as JsonObject[], rowIds(form.getValues(), entry), edit, instance.nextRowId);
    if (!edited) return;
    if (!('rows' in edited)) { report([...currentErrors.current, ...edited.errors]); return; }
    const patch: JsonObject = {};
    writeValue(patch, entry.node.binding.path, edited.rows);
    const merged = context.mergeValues(before, patch);
    if (merged.values === null) { report([...currentErrors.current, ...merged.errors]); return; }
    const targets = errorTargets();
    const order = orders(); order.set(entry.key, edited.ids);
    write(merged.values, order);
    refresh(targets);
    const row = repeaterRows(form.getValues(), entry).find(row => row.id === edited.focusId);
    const first = row?.fields.find(field => field.state.visible[currentOptions.current.device] && !field.state.disabled && !field.state.readOnly);
    pendingFocus.current = { key: first?.key ?? entry.key, ...(element ? { element } : {}) };
    emit(before, getValues(), 'user', [entry.node.binding.path]);
  }

  function renderFailed(entry: RendererField) {
    const field = resolveField(entry.key);
    if (!field) return;
    const error = rendererError('renderer.field_exception', '字段界面加载失败，请检查字段定义。', field.path, field.node.id);
    renderErrors.current.set(field.key, error);
    report([...currentErrors.current.filter(error => !fieldError(error, field)), error]);
  }

  useEffect(() => { refresh(errorTargets()); }, [device]);
  useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    pendingFocus.current = null;
    const element = pending.element?.isConnected && !pending.element.matches(':disabled, [aria-disabled="true"], [data-disabled]') ? pending.element : focusable(pending.key);
    element?.focus();
  }, [structure]);

  const fields = liveFields();
  const fieldById = new Map(fields.filter(field => instance.fieldById.has(field.node.id)).map(field => [field.node.id, field]));
  return { form, fields, fieldById, errors, handle, inputs, change, blur, renderFailed, canEdit, editRepeater,
    rowsFor: (entry: RendererRepeater) => repeaterRows(form.getValues(), entry) };
}
