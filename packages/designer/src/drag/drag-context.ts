import { createContext, useContext } from 'react';
import type { SchemaNode } from '@myformbraid/core';
import type { DragList, DragPoint, DragRect, DragTarget } from '../state/drag-target';
import type { DesignerController } from '../state/use-designer';

export type DragData =
  | { kind: 'node'; nodeId: string; component: SchemaNode['component']; title: string }
  | { kind: 'palette'; component: SchemaNode['component']; title: string };

export interface ListData {
  kind: 'list';
  parentId: string | null;
  title: string;
  axis: DragList['axis'];
}

export interface NodeData {
  kind: 'node';
  nodeId: string;
  parentId: string | null;
  index: number;
  container: boolean;
}

export interface Preview {
  target: DragTarget | null;
  reason: string | undefined;
}

export interface DragView extends Preview {
  active: DragData | null;
  height: number;
  width: number;
  span: number;
  placeholderId: string;
  reducedMotion: boolean;
  settlingNodeId: string | undefined;
}

export interface DropPreviewRequest {
  nodeId: string | undefined;
  component: SchemaNode['component'];
  title: string;
  from: DragRect;
  fallback: DragRect;
}

export const emptyPreview: Preview = { target: null, reason: undefined };
export const dragTransition = { duration: 200, easing: 'cubic-bezier(.2, 0, 0, 1)' };
export const DesignerDrag = createContext<DragView | null>(null);
export const DesignerControllerContext = createContext<DesignerController | null>(null);

export function useDragView() { return useContext(DesignerDrag)!; }
export const dragId = (id: string) => `node:${id}`;
export const listId = (id: string | null) => `list:${JSON.stringify(id)}`;
export const targetKey = (target: DragTarget | null) => target ? JSON.stringify([target.parentId, target.index, target.anchorId, target.intent]) : '';
export const targetId = (target: DragTarget) => target.anchorId ? dragId(target.anchorId) : listId(target.parentId);
export const rectContains = (rect: DragRect, point: DragPoint) => point.x >= rect.left && point.x <= rect.left + rect.width && point.y >= rect.top && point.y <= rect.top + rect.height;
