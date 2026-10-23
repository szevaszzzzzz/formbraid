import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from 'zustand';
import type { Schema } from '@formbraid/core';
import type { FormDesignerProps } from '../types/designer';
import { createDesignerStore } from './designer-store';
import { createCatalog } from './catalog';
import { appendNode, checkSchema, designerError, editNode, indexNodes, insertionError, insertionTarget, prepareFields } from './schema';
import type { NodeEdit, NodeEntry } from './schema';

export function useDesigner(props: FormDesignerProps) {
  const [registered] = useState(() => prepareFields(props.fields ?? []));
  const [store] = useState(createDesignerStore);
  const selectedId = useStore(store, state => state.selectedId);
  const errors = useStore(store, state => state.errors);
  const checked = useMemo(() => checkSchema(props.schema, registered.fields), [props.schema, registered]);
  const index = useMemo(() => checked.schema ? indexNodes(checked.schema) : new Map<string, NodeEntry>(), [checked.schema]);
  const catalog = useMemo(() => createCatalog(registered.fields), [registered]);
  const selected = selectedId === null ? undefined : index.get(selectedId);
  const target = insertionTarget(index, selectedId);
  const live = useRef({ schema: checked.schema, change: props.onSchemaChange });
  live.current = { schema: checked.schema, change: props.onSchemaChange };

  useEffect(() => {
    if (selectedId !== null && !index.has(selectedId)) store.setState({ selectedId: null });
  }, [index, selectedId, store]);
  useEffect(() => { if (store.getState().errors.length) store.setState({ errors: [] }); }, [checked.schema, store]);

  const configurationErrors = [...registered.errors, ...checked.errors,
    ...(typeof props.onSchemaChange === 'function' ? [] : [designerError('onSchemaChange 必须是函数。', ['options', 'onSchemaChange'])])];

  function publish(next: Schema): boolean {
    if (!live.current.schema || configurationErrors.length || typeof live.current.change !== 'function') return false;
    const result = checkSchema(next, registered.fields);
    store.setState({ errors: result.errors });
    if (!result.schema) return false;
    if (JSON.stringify(result.schema) !== JSON.stringify(live.current.schema)) live.current.change(result.schema);
    return true;
  }

  return { schema: checked.schema, fields: registered.fields, catalog, index, selected, target, errors, configurationErrors,
    select(id: string | null) {
      if (id === null || live.current.schema && indexNodes(live.current.schema).has(id)) store.setState({ selectedId: id, errors: [] });
    },
    add(component: string) {
      const schema = live.current.schema;
      const item = catalog.find(item => item.component === component);
      if (!schema || !item || configurationErrors.length) return;
      const selectedId = store.getState().selectedId;
      const reason = insertionError(insertionTarget(indexNodes(schema), selectedId), item.component);
      if (reason) { store.setState({ errors: [designerError(reason)] }); return; }
      const next = appendNode(schema, selectedId, item);
      if (publish(next.schema)) store.setState({ selectedId: next.id });
    },
    update(id: string, edit: NodeEdit): boolean {
      const schema = live.current.schema;
      // 旧属性控件的回调不能改写新的选中节点或已被宿主移除的节点。
      if (!schema || store.getState().selectedId !== id || !indexNodes(schema).has(id)) return false;
      return publish(editNode(schema, id, edit));
    },
  };
}

export type DesignerController = ReturnType<typeof useDesigner>;
