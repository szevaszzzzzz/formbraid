import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { importSchema } from '@myformbraid/core';
import type { Diagnostic, FormRule, FormSettings, Schema } from '@myformbraid/core';
import type { FormDesignerProps } from '../types/designer';
import { createDesignerStore } from './designer-store';
import { createCatalog } from './catalog';
import { appendNode, checkSchema, designerError, editNode, indexNodes, insertionError, insertionErrorAt, insertionTarget, prepareFields, reconcileSchema } from './schema';
import type { NodeEdit, NodeEntry, NodePosition } from './schema';
import { adjacentPosition, copyNode, deleteNode, moveError, moveNode } from './structure';
import type { MovePosition, StructuralEdit } from './structure';
import { planHistory } from './history';
import type { HistoryAction, PendingEdit } from './history';

export function useDesigner(props: FormDesignerProps) {
  const [registered] = useState(() => prepareFields(props.fields ?? []));
  const [store] = useState(createDesignerStore);
  const selectedId = useStore(store, state => state.selectedId);
  const errors = useStore(store, state => state.errors);
  const canUndo = useStore(store, state => state.past.length > 0);
  const canRedo = useStore(store, state => state.future.length > 0);
  const inspectorEpoch = useStore(store, state => state.inspectorEpoch);
  const previousSchema = useRef<Schema | null>(null);
  const checked = useMemo(() => {
    const result = checkSchema(props.schema, registered.fields);
    if (!result.schema) {
      previousSchema.current = null;
      return result;
    }
    const reconciled = reconcileSchema(previousSchema.current, result.schema);
    previousSchema.current = reconciled;
    return { schema: reconciled, errors: [] as Diagnostic[] };
  }, [props.schema, registered]);
  const index = useMemo(() => checked.schema ? indexNodes(checked.schema) : new Map<string, NodeEntry>(), [checked.schema]);
  const catalog = useMemo(() => createCatalog(registered.fields), [registered]);
  const selected = selectedId === null ? undefined : index.get(selectedId);
  const target = insertionTarget(index, selectedId);
  const configurationErrors = [...registered.errors, ...checked.errors,
    ...(typeof props.onSchemaChange === 'function' ? [] : [designerError('onSchemaChange 必须是函数。', ['options', 'onSchemaChange'])])];
  const json = useMemo(() => checked.schema ? JSON.stringify(checked.schema) : null, [checked.schema]);
  const live = useRef({ schema: checked.schema, json, index, change: props.onSchemaChange, valid: configurationErrors.length === 0 });
  live.current = { schema: checked.schema, json, index, change: props.onSchemaChange, valid: configurationErrors.length === 0 };
  const baseline = useRef<string | null>(null);
  const pending = useRef<PendingEdit | null>(null);

  /** 只有宿主回传候选结构，才推进历史；外部替换建立新的历史基线。 */
  function synchronize() {
    const current = live.current;
    if (current.json === baseline.current) return;
    const request = pending.current;
    const accepted = request !== null && request.from.json === baseline.current && request.to.json === current.json;
    baseline.current = current.json;
    pending.current = null;
    const state = store.getState();
    const nextSelection = accepted && request.selectionEpoch === state.selectionEpoch ? request.to.selectedId : state.selectedId;
    store.setState({
      past: accepted ? request.past : [], future: accepted ? request.future : [],
      lastMerge: accepted ? request.lastMerge : null, errors: [],
      selectedId: nextSelection !== null && current.index.has(nextSelection) ? nextSelection : null,
      inspectorEpoch: state.inspectorEpoch + (!accepted || request.replay ? 1 : 0),
    });
  }
  useEffect(synchronize, [json, store]);

  function publish(next: Schema, nextSelection = store.getState().selectedId, action: HistoryAction = 'edit', mergeKey?: string): boolean {
    synchronize();
    const current = live.current;
    if (!current.schema || !current.valid || current.json === null || typeof current.change !== 'function') return false;
    const result = checkSchema(next, registered.fields);
    store.setState({ errors: result.errors });
    if (!result.schema) return false;
    const json = JSON.stringify(result.schema);
    if (json === current.json) return true;
    const state = store.getState();
    const request = planHistory(state, { json: current.json, selectedId: state.selectedId }, { json, selectedId: nextSelection }, action, state.selectionEpoch, mergeKey);
    pending.current = request;
    try { current.change(result.schema); return true; }
    catch {
      if (pending.current === request) pending.current = null;
      store.setState({ errors: [designerError('宿主未能接收表单修改。')] });
      return false;
    }
  }

  function structuralEdit(id: string | null, operation: (schema: Schema, id: string) => StructuralEdit) {
    synchronize();
    const current = live.current;
    if (!current.schema || !current.valid || id === null || !current.index.has(id)) return;
    const next = operation(current.schema, id);
    return publish(next.schema, next.selectedId);
  }

  function selectedEdit(operation: (schema: Schema, id: string) => StructuralEdit) {
    synchronize();
    return structuralEdit(store.getState().selectedId, operation);
  }

  return { schema: checked.schema, fields: registered.fields, catalog, index, selected, target, errors, configurationErrors, inspectorEpoch,
    // 宿主已回传删除结果、选中快照尚未同步时，不提前将焦点送到全局工具栏。
    selectionPending: selectedId !== null && !index.has(selectedId),
    canUndo: canUndo && configurationErrors.length === 0, canRedo: canRedo && configurationErrors.length === 0,
    reportError(message: string) { store.setState({ errors: [designerError(message)] }); },
    select(id: string | null) {
      synchronize();
      if (id === null || live.current.index.has(id)) {
        store.setState(state => state.selectedId === id
          ? { errors: [] }
          : { selectedId: id, errors: [], lastMerge: null, selectionEpoch: state.selectionEpoch + 1 });
      }
    },
    add(component: string, position?: NodePosition) {
      synchronize();
      const schema = live.current.schema;
      const item = catalog.find(item => item.component === component);
      if (!schema || !item || !live.current.valid) return;
      const selectedId = store.getState().selectedId;
      const reason = position ? insertionErrorAt(schema, position, item.component, live.current.index)
        : insertionError(insertionTarget(live.current.index, selectedId), item.component);
      if (reason) { store.setState({ errors: [designerError(reason)] }); return; }
      const next = appendNode(schema, position ? position.parentId : selectedId, item);
      // 先在目标作用域生成 ID、binding 和默认值，再定位；只发布一次完整编辑。
      return publish(position ? moveNode(next.schema, next.id, position) : next.schema, next.id) ? next.id : undefined;
    },
    update(id: string, edit: NodeEdit, mergeKey?: string): boolean {
      synchronize();
      const schema = live.current.schema;
      // 旧属性控件的回调不能改写新的选中节点或已被宿主移除的节点。
      if (!schema || store.getState().selectedId !== id || !indexNodes(schema).has(id)) return false;
      return publish(editNode(schema, id, edit), undefined, 'edit', mergeKey);
    },
    updateSettings(edit: (settings: FormSettings) => FormSettings, mergeKey?: string): boolean {
      synchronize();
      const current = live.current;
      if (!current.schema || !current.valid) return false;
      return publish({ ...current.schema, settings: edit(current.schema.settings ?? {}) }, undefined, 'edit', mergeKey);
    },
    updateRules(edit: (rules: FormRule[]) => FormRule[]): { ok: boolean; errors: Diagnostic[] } {
      synchronize();
      const current = live.current;
      if (!current.schema || !current.valid) return { ok: false, errors: [designerError('当前表单不可编辑。')] };
      const nextRules = edit([...(current.schema.rules ?? [])]);
      const { rules: _previous, ...rest } = current.schema;
      const candidate: Schema = nextRules.length ? { ...rest, rules: nextRules } : rest;
      const ok = publish(candidate);
      return { ok, errors: ok ? [] : store.getState().errors };
    },
    loadJson(text: string): { json: string | null; errors: Diagnostic[] } {
      const parsed = importSchema(text, { customFields: registered.fields.map(field => field.component) });
      if (!parsed.schema) return { json: null, errors: parsed.diagnostics };
      if (!publish(parsed.schema, null, 'load')) return { json: null, errors: store.getState().errors };
      return { json: JSON.stringify(parsed.schema), errors: [] };
    },
    copySelected() { return selectedEdit(copyNode); },
    deleteSelected() { return selectedEdit(deleteNode); },
    copy(id: string) { return structuralEdit(id, copyNode); },
    remove(id: string) { return structuralEdit(id, deleteNode); },
    moveAdjacent(id: string, direction: -1 | 1): boolean {
      synchronize();
      const current = live.current;
      if (!current.schema || !current.valid) return false;
      const position = adjacentPosition(current.schema, id, direction, current.index);
      return position ? publish(moveNode(current.schema, id, position), id) : false;
    },
    move(id: string, position: MovePosition): boolean {
      synchronize();
      const current = live.current;
      if (!current.schema || !current.valid) return false;
      const reason = moveError(current.schema, id, position, current.index);
      if (reason) { store.setState({ errors: [designerError(reason)] }); return false; }
      return publish(moveNode(current.schema, id, position), id);
    },
    undo() {
      synchronize();
      const previous = store.getState().past.at(-1);
      if (previous) publish(JSON.parse(previous.json) as Schema, previous.selectedId, 'undo');
    },
    redo() {
      synchronize();
      const next = store.getState().future.at(-1);
      if (next) publish(JSON.parse(next.json) as Schema, next.selectedId, 'redo');
    },
  };
}

export type DesignerController = ReturnType<typeof useDesigner>;
