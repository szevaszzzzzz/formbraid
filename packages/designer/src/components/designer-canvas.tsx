import type { CSSProperties } from 'react';
import type { Schema, SchemaNode } from '@formbraid/core';
import { FormRenderer } from '@formbraid/renderer';
import { Button } from '@formbraid/renderer/ui';
import type { DesignerController } from '../state/use-designer';
import { nodeTitle } from '../state/catalog';

export function DesignerCanvas({ designer }: { designer: DesignerController }) {
  const schema = designer.schema!;
  function list(nodes: SchemaNode[], label: string, grid = false, gap?: number) {
    return <ol className={`formbraid-designer-node-list ${grid ? 'formbraid-designer-grid' : ''}`} aria-label={label} style={grid ? { gap: gap ?? 16 } : undefined}>
      {nodes.map(node => <li key={node.id} data-designer-node={node.id} data-selected={designer.selected?.node.id === node.id}
        className="formbraid-designer-node" style={node.component === 'grid-column' ? { '--formbraid-designer-span': node.props?.span ?? 24 } as CSSProperties : undefined}
        onClick={event => { event.stopPropagation(); designer.select(node.id); }}>
        <Button variant={designer.selected?.node.id === node.id ? 'secondary' : 'ghost'} size="sm" className="formbraid-designer-node-handle"
          aria-pressed={designer.selected?.node.id === node.id} aria-label={`选择${nodeTitle(node, designer.catalog)}`}>{nodeTitle(node, designer.catalog)}</Button>
        {(node.state?.visible === false || node.view?.devices?.length === 0) && <span className="formbraid-designer-note">填写时隐藏</span>}
        {node.state?.readOnly && <span className="formbraid-designer-note">填写时只读</span>}
        {node.state?.disabled && <span className="formbraid-designer-note">填写时禁用</span>}
        {'children' in node ? <>
          {node.component === 'card' && node.props?.title && <p className="formbraid-designer-note">{node.props.title}</p>}
          {node.component === 'card' && node.props?.description && <p className="formbraid-designer-note">{node.props.description}</p>}
          {node.kind === 'collection' && <p className="formbraid-designer-note">行模板 · 在此添加每行字段</p>}
          {node.children.length ? list(node.children, `${nodeTitle(node, designer.catalog)}的子节点`, node.component === 'grid', node.component === 'grid' ? node.props?.gap : undefined) : <p className="formbraid-designer-note">选择此容器，从左侧添加内容。</p>}
        </> : <div inert aria-hidden="true" className="formbraid-designer-field-preview"><FormRenderer key={JSON.stringify(node)} fields={designer.fields}
          schema={previewSchema(schema, node)} /></div>}
      </li>)}
    </ol>;
  }
  return schema.nodes.length ? list(schema.nodes, '表单节点') : <p className="formbraid-designer-note">从左侧添加字段。</p>;
}

/** 画布展示叶子结构与默认值；填写状态、联动及终端效果由完整 renderer 消费 Schema。 */
function previewSchema(schema: Schema, node: SchemaNode): Schema {
  return { format: schema.format, schemaVersion: schema.schemaVersion,
    ...(schema.settings ? { settings: schema.settings } : {}),
    nodes: [{ ...node, state: { visible: true, readOnly: false, disabled: false }, view: { devices: ['desktop', 'mobile'] } }],
  };
}
