import { createValueContext, parseSchema } from '@formbraid/core';
import type { Diagnostic, SchemaNode } from '@formbraid/core';
import { builtinFields } from '../fields/builtins';
import type { FieldComponent, FieldDefinition } from '../types/field';
import type { FormRendererProps } from '../types/renderer';
import type { RendererBinding, RendererField, RendererInstance, RendererRepeater } from '../types/instance';
import { rendererError } from '../shared/diagnostics';
import { snapshot } from '../shared/json';
import { registerFields } from './field-registry';
import { resolveNodeState } from './node-state';
import type { RendererNodeState } from './node-state';

export function createRendererInstance(props: FormRendererProps): { instance: RendererInstance; errors: [] } | { instance: null; errors: Diagnostic[] } {
  const registered = registerFields(props.fields === undefined ? [] : props.fields);
  if (registered.errors.length) return { instance: null, errors: registered.errors };
  const parsed = parseSchema(props.schema, { customFields: registered.fields.map(field => field.component) });
  if (parsed.schema === null) return { instance: null, errors: parsed.diagnostics.map(error =>
    error.path[0] === 'options' && error.path[1] === 'customFields'
      ? { ...error, path: ['options', 'fields', ...error.path.slice(2), 'component'] }
      : error) };
  const schema = parsed.schema;
  const unsupported: Diagnostic[] = [];
  if (schema.rules?.length) unsupported.push(rendererError('renderer.unsupported_rules', '当前渲染阶段尚不支持联动规则。', ['rules']));
  if (unsupported.length) return { instance: null, errors: unsupported };
  const created = createValueContext(schema, props.initialValues, { fields: registered.fields });
  if (created.context === null) return { instance: null, errors: created.errors };
  const definitions = new Map<string, FieldDefinition<FieldComponent>>(builtinFields.map(field => [field.component, field]));
  for (const field of registered.fields) {
    definitions.set(field.component, {
      ...field,
      defaultValue: snapshot(field.defaultValue),
      ...(field.defaultProps === undefined ? {} : { defaultProps: snapshot(field.defaultProps) }),
    });
  }
  const frozenFields = registered.fields.map(field => definitions.get(field.component)! as FieldDefinition);
  const bindings: RendererBinding[] = [];
  const fields: RendererField[] = [];
  const repeaters: RendererRepeater[] = [];
  function collect(nodes: SchemaNode[], target: RendererBinding[], scopeFields: RendererField[], parent?: RendererNodeState) {
    for (const node of nodes) {
      const state = resolveNodeState(node, parent);
      if (node.kind === 'layout') collect(node.children, target, scopeFields, state);
      else if (node.kind === 'field') {
        const field: RendererField = {
          kind: 'field', key: `f${scopeFields.length}`, node, definition: definitions.get(node.component)!, state, path: [...node.binding.path],
        };
        scopeFields.push(field);
        target.push(field);
      } else if (node.kind === 'collection') {
        const rowFields: RendererField[] = [];
        collect(node.children, [], rowFields, state);
        const repeater: RendererRepeater = {
          kind: 'repeater', key: `c${repeaters.length}`, node, state, fields: rowFields,
          createRow() {
            const result = createValueContext({ format: schema.format, schemaVersion: schema.schemaVersion, nodes: node.children }, undefined, { fields: frozenFields });
            return result.context === null ? { values: null, errors: result.errors } : { values: result.context.getInitialValues(), errors: [] };
          },
        };
        repeaters.push(repeater);
        target.push(repeater);
      }
    }
  }
  collect(schema.nodes, bindings, fields);
  let rowSequence = 0;
  return { instance: {
    schema, context: created.context, bindings, fieldById: new Map(fields.map(field => [field.node.id, field])), repeaters,
    repeaterById: new Map(repeaters.map(entry => [entry.node.id, entry])), nextRowId: () => `r${rowSequence++}`,
  }, errors: [] };
}
