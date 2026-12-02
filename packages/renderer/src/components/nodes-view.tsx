import { useId } from 'react';
import type { CSSProperties } from 'react';
import type { CardNode, Device, SchemaNode } from '@myformbraid/core';
import type { RendererInstance, RendererRow } from '../types/instance';
import { isNodeVisible } from '../state/node-state';
import type { useRenderer } from '../state/use-renderer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { FieldSeparator, Separator } from '../ui/separator';
import { FieldView } from './field-view';
import { RepeaterView } from './repeater-view';

interface NodesViewProps {
  nodes: SchemaNode[];
  instance: RendererInstance;
  controller: ReturnType<typeof useRenderer>;
  prefix: string;
  device: Device;
  readOnly: boolean;
  row?: RendererRow;
  descriptionId?: string;
}

export function NodesView({ nodes, ...props }: NodesViewProps) {
  return <>{nodes.map(node => <NodeView key={node.id} node={node} {...props} />)}</>;
}

function NodeView({ node, ...props }: Omit<NodesViewProps, 'nodes'> & { node: SchemaNode }) {
  if (node.kind === 'field') return <FieldView entry={(props.row?.fieldById ?? props.controller.fieldById).get(node.id)!} controller={props.controller}
    schema={props.instance.schema} prefix={props.prefix} device={props.device} readOnly={props.readOnly} descriptionId={props.descriptionId} />;
  if (!isNodeVisible(node, props.device)) return null;
  if (node.kind === 'collection') return <RepeaterView entry={props.instance.repeaterById.get(node.id)!} controller={props.controller}
    prefix={props.prefix} device={props.device} readOnly={props.readOnly} size={props.instance.schema.settings?.size ?? 'default'}
    renderNodes={(nodes, row, descriptionId) => <NodesView nodes={nodes} {...props} row={row} descriptionId={descriptionId} />} />;

  switch (node.component) {
    case 'grid':
      return <div className="formbraid-grid" data-device={props.device} style={node.props?.gap === undefined ? undefined : { gap: node.props.gap }}>
        <NodesView nodes={node.children} {...props} />
      </div>;
    case 'grid-column':
      return <div className="formbraid-node-list formbraid-grid-column"
        style={{ '--formbraid-column-span': node.props?.span ?? 24 } as CSSProperties}>
        <NodesView nodes={node.children} {...props} />
      </div>;
    case 'card':
      return <CardView node={node} {...props} />;
    case 'text':
      return <p className="formbraid-static-text">{node.props?.content ?? ''}</p>;
    case 'divider':
      return node.props?.text ? <FieldSeparator role="separator" aria-orientation="horizontal" aria-label={node.props.text}>
        {node.props.text}
      </FieldSeparator> : <Separator />;
  }
}

function CardView({ node, ...props }: Omit<NodesViewProps, 'nodes'> & { node: CardNode }) {
  const id = useId();
  const title = node.props?.title;
  const description = node.props?.description;
  // Schema ID 可以包含空白；无障碍引用使用 React 生成的 DOM ID。
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  return <Card role="group" aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : node.label?.text}
    aria-describedby={description ? descriptionId : undefined}>
    {(title || description) && <CardHeader>
      {title && <CardTitle id={titleId}>{title}</CardTitle>}
      {description && <CardDescription id={descriptionId}>{description}</CardDescription>}
    </CardHeader>}
    <CardContent className="formbraid-node-list"><NodesView nodes={node.children} {...props} /></CardContent>
  </Card>;
}
