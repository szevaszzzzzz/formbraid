import type { Diagnostic, JsonObject } from '@myformbraid/core';
import type { RendererRepeater } from '../types/instance';

export type RowEdit = { type: 'append' } | { type: 'remove'; id: string } | { type: 'move'; id: string; index: number };

export function editRows(repeater: RendererRepeater, rows: JsonObject[], ids: string[], edit: RowEdit, nextId: () => string):
  { rows: JsonObject[]; ids: string[]; focusId: string | undefined; errors: [] } | { errors: Diagnostic[] } | null {
  const nextRows = [...rows];
  const nextIds = [...ids];
  if (edit.type === 'append') {
    if (rows.length >= (repeater.node.props?.maxRows ?? Infinity)) return null;
    const created = repeater.createRow();
    if (created.values === null) return { errors: created.errors.map(error => ({
      ...error, path: [...repeater.node.binding.path, rows.length, ...error.path],
    })) };
    const id = nextId();
    nextRows.push(created.values);
    nextIds.push(id);
    return { rows: nextRows, ids: nextIds, focusId: id, errors: [] };
  }
  const index = ids.indexOf(edit.id);
  if (index < 0) return null;
  if (edit.type === 'remove') {
    nextRows.splice(index, 1);
    nextIds.splice(index, 1);
    return { rows: nextRows, ids: nextIds, focusId: nextIds[Math.min(index, nextIds.length - 1)], errors: [] };
  }
  if (!Number.isInteger(edit.index) || edit.index < 0 || edit.index >= ids.length || edit.index === index) return null;
  nextRows.splice(edit.index, 0, nextRows.splice(index, 1)[0]!);
  nextIds.splice(edit.index, 0, nextIds.splice(index, 1)[0]!);
  return { rows: nextRows, ids: nextIds, focusId: edit.id, errors: [] };
}
