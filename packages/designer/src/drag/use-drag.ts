import { useContext, useEffect, useState } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import type { SortingStrategy } from '@dnd-kit/sortable';
import type { SchemaNode } from '@myformbraid/core';
import { nodeTitle } from '../state/catalog';
import type { PaletteItem } from '../state/catalog';
import { DesignerControllerContext, dragId, dragTransition, listId, useDragView } from './drag-context';
import type { DragData, ListData } from './drag-context';

// DOM 顺序由预览占位决定；sortable 只处理布局变化，避免再次排序而产生双重位移。
export const projectedSorting: SortingStrategy = () => null;

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(media.matches);
    update(); media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return reduced;
}

export function useCanvasNode(node: SchemaNode): ReturnType<typeof useSortable> {
  const designer = useContext(DesignerControllerContext)!;
  const { reducedMotion, settlingNodeId } = useDragView();
  const entry = designer.index.get(node.id)!;
  const siblings = entry.parent && 'children' in entry.parent ? entry.parent.children : designer.schema!.nodes;
  return useSortable({ id: dragId(node.id), data: { kind: 'node', nodeId: node.id, component: node.component, title: nodeTitle(node, designer.catalog),
    parentId: entry.parent?.id ?? null, index: siblings.findIndex(item => item.id === node.id), container: 'children' in node },
    transition: reducedMotion ? null : dragTransition, animateLayoutChanges: ({ isSorting, wasDragging }) => !reducedMotion && settlingNodeId !== node.id && (isSorting || wasDragging), attributes: { roleDescription: '可移动节点' } });
}

export function usePaletteItem(item: PaletteItem): ReturnType<typeof useDraggable> {
  return useDraggable({ id: `palette:${item.component}`, data: { kind: 'palette', component: item.component, title: item.label } satisfies DragData, attributes: { roleDescription: '可添加组件' } });
}

export function useCanvasList(parentId: string | null, title: string, grid: boolean): ReturnType<typeof useDroppable> {
  return useDroppable({ id: listId(parentId), data: { kind: 'list', parentId, title, axis: grid ? 'grid' : 'vertical' } satisfies ListData });
}

export function usePlaceholder(): ReturnType<typeof useSortable> {
  const { placeholderId } = useDragView();
  return useSortable({ id: placeholderId, disabled: { draggable: true, droppable: true }, data: { kind: 'placeholder' } });
}
