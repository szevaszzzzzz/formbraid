import type { ReactNode } from 'react';
import type { Device, FormSettings, SchemaNode } from '@myformbraid/core';
import { ArrowDownIcon, ArrowUpIcon, Trash2Icon } from 'lucide-react';
import type { RendererRepeater, RendererRow } from '../types/instance';
import type { useRenderer } from '../state/use-renderer';
import { repeaterError } from '../state/errors';
import { isNodeVisible } from '../state/node-state';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

interface RepeaterViewProps {
  entry: RendererRepeater;
  controller: ReturnType<typeof useRenderer>;
  prefix: string;
  device: Device;
  readOnly: boolean;
  size: NonNullable<FormSettings['size']>;
  renderNodes(nodes: SchemaNode[], row: RendererRow, descriptionId: string): ReactNode;
}

export function RepeaterView({ entry, controller, prefix, device, readOnly, size, renderNodes }: RepeaterViewProps) {
  const rows = controller.rowsFor(entry);
  const id = `${prefix}-${entry.key}`;
  const labelId = `${id}-label`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const label = entry.node.label?.text ?? '子表单';
  const locked = readOnly || entry.state.readOnly;
  const disabled = entry.state.disabled;
  const errors = controller.errors.filter(error => repeaterError(error, entry));
  const columns = entry.node.children.filter(node => isNodeVisible(node, device));
  function heading(node: SchemaNode) {
    if (node.label) return node.label.text;
    if (node.kind === 'field') return entry.fields.find(field => field.node.id === node.id)!.definition.label;
    if (node.component === 'card') return node.props?.title ?? '分组';
    return node.kind === 'display' ? '说明' : '布局';
  }
  function actions(row: RendererRow) {
    // 鼠标操作保持当前控件焦点，避免失焦错误撑高行后使按下/抬起落在不同位置；键盘照常聚焦。
    return !locked && <div className="formbraid-row-actions" aria-label={`第 ${row.index + 1} 行操作`}
      onMouseDown={event => event.preventDefault()}>
      <Button variant="ghost" size="icon-xs" aria-label={`上移第 ${row.index + 1} 行`} disabled={disabled || row.index === 0}
        onClick={event => controller.editRepeater(entry, { type: 'move', id: row.id, index: row.index - 1 }, event.currentTarget)}><ArrowUpIcon aria-hidden="true" /></Button>
      <Button variant="ghost" size="icon-xs" aria-label={`下移第 ${row.index + 1} 行`} disabled={disabled || row.index === rows.length - 1}
        onClick={event => controller.editRepeater(entry, { type: 'move', id: row.id, index: row.index + 1 }, event.currentTarget)}><ArrowDownIcon aria-hidden="true" /></Button>
      <Button variant="ghost" size="icon-xs" aria-label={`删除第 ${row.index + 1} 行`} disabled={disabled}
        onClick={() => controller.editRepeater(entry, { type: 'remove', id: row.id })}><Trash2Icon aria-hidden="true" /></Button>
    </div>;
  }
  return <section className="formbraid-repeater formbraid-node-list" role="group" tabIndex={-1} aria-labelledby={labelId}
    aria-describedby={[entry.node.label?.help ? helpId : '', errors.length ? errorId : ''].filter(Boolean).join(' ') || undefined}
    aria-disabled={disabled || undefined} data-invalid={errors.length > 0 || undefined}
    ref={element => { if (element) controller.inputs.current.set(entry.key, element); else controller.inputs.current.delete(entry.key); }}>
    <div className="formbraid-repeater-heading">
      <div><span id={labelId} className="formbraid-repeater-label">{label}{entry.node.validation?.required && <span className="formbraid-required" aria-hidden="true"> *</span>}</span>
        {entry.node.label?.help && <p className="formbraid-field-help" id={helpId}>{entry.node.label.help}</p>}</div>
      <span className="formbraid-muted">{rows.length} 行</span>
    </div>
    {rows.length === 0 ? <p className="formbraid-empty-form">当前没有数据行。</p> : device === 'desktop' ? <Table aria-labelledby={labelId}>
      <TableHeader><TableRow><TableHead scope="col">行</TableHead>
        {columns.map(node => <TableHead key={node.id} scope="col">{heading(node)}{node.kind === 'field' && node.validation?.required && <span className="formbraid-required" aria-hidden="true"> *</span>}</TableHead>)}
        {!locked && <TableHead scope="col">操作</TableHead>}</TableRow></TableHeader>
      <TableBody>{rows.map(row => {
        const titleId = `${id}-${row.id}-title`;
        return <TableRow key={row.id} data-row-id={row.id}>
          <TableHead scope="row" id={titleId}>第 {row.index + 1} 行</TableHead>
          {columns.map(node => <TableCell key={node.id} className="formbraid-repeater-cell" data-component={node.component}>{renderNodes([node], row, titleId)}</TableCell>)}
          {!locked && <TableCell>{actions(row)}</TableCell>}
        </TableRow>;
      })}</TableBody>
    </Table> : <div className="formbraid-node-list">{rows.map(row => {
      const titleId = `${id}-${row.id}-title`;
      return <Card key={row.id} data-row-id={row.id} role="group" aria-labelledby={titleId}>
        <CardHeader><div className="formbraid-repeater-heading"><CardTitle id={titleId}>第 {row.index + 1} 行</CardTitle>{actions(row)}</div></CardHeader>
        <CardContent className="formbraid-node-list">{renderNodes(entry.node.children, row, titleId)}</CardContent>
      </Card>;
    })}</div>}
    {errors.length > 0 && <div id={errorId} className="formbraid-field-error" role="alert">{errors.map((error, index) => <p key={index}>{error.message}</p>)}</div>}
    {!locked && <div><Button variant="outline" size={size} onMouseDown={event => event.preventDefault()}
      disabled={disabled || rows.length >= (entry.node.props?.maxRows ?? Infinity)}
      onClick={() => controller.editRepeater(entry, { type: 'append' })}>{entry.node.props?.addLabel ?? '新增一行'}</Button></div>}
  </section>;
}
