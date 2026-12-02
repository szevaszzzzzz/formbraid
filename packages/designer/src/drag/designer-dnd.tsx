import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { DndContext, DragOverlay, KeyboardSensor, MeasuringStrategy, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { CollisionDetection, KeyboardCoordinateGetter, Modifier } from '@dnd-kit/core';
import type { SchemaNode } from '@myformbraid/core';
import { nodeTitle } from '../state/catalog';
import { insertionErrorAt } from '../state/schema';
import { moveError } from '../state/structure';
import { resolveDragTarget } from '../state/drag-target';
import type { DragList, DragPoint, DragRect, DragTarget } from '../state/drag-target';
import type { DesignerController } from '../state/use-designer';
import { nodeActionEntry } from '../shared/node-focus';
import { ComponentIcon } from '../components/component-icon';
import { DesignerControllerContext, DesignerDrag, emptyPreview, listId, rectContains, targetId, targetKey } from './drag-context';
import type { DragData, DropPreviewRequest, ListData, NodeData, Preview } from './drag-context';
import { DropPreview } from './drag-overlay';
import { useReducedMotion } from './use-drag';

function dropError(designer: DesignerController, source: DragData, target: DragTarget): string | undefined {
  return source.kind === 'palette' ? insertionErrorAt(designer.schema!, target, source.component, designer.index)
    : moveError(designer.schema!, source.nodeId, target, designer.index);
}

function describeTarget(designer: DesignerController, target: DragTarget): string {
  const parent = target.parentId === null ? undefined : designer.index.get(target.parentId)?.node;
  const anchor = target.anchorId === null ? undefined : designer.index.get(target.anchorId)?.node;
  const position = anchor ? `${nodeTitle(anchor, designer.catalog)}${target.intent === 'after' ? '之后' : '之前'}` : '内部';
  return `目标：${parent ? nodeTitle(parent, designer.catalog) : '表单'}，${position}，第 ${target.index + 1} 个位置。`;
}

/** 悬停仅更新布局预览；合法放下才向受控宿主发布一次。 */
export function DesignerDnd({ designer, container, children }: { designer: DesignerController; container: HTMLElement | null; children: ReactNode }) {
  const id = useId();
  const placeholderId = `preview:${id}`;
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState<DragData | null>(null);
  const [preview, setPreview] = useState<Preview>(emptyPreview);
  const [height, setHeight] = useState(96);
  const [width, setWidth] = useState(0);
  const [span, setSpan] = useState(12);
  const [release, setRelease] = useState<DropPreviewRequest | null>(null);
  const current = useRef(designer); current.current = designer;
  const root = useRef(container); root.current = container;
  const source = useRef<DragData | null>(null);
  const resolved = useRef<Preview>(emptyPreview);
  const startSchema = useRef<string | null>(null);
  const keyboardTarget = useRef<DragTarget | null>(null);
  const lastPoint = useRef<DragPoint | null>(null);
  const pointer = useRef<DragPoint | null>(null);
  const sourceRect = useRef<DragRect>({ left: 0, top: 0, width: 0, height: 0 });
  const keyboardDrag = useRef(false);

  useEffect(() => {
    // 滚动会改变命中几何；普通预览重排不应在鼠标静止时重新选择落点。
    const invalidate = () => { lastPoint.current = null; };
    window.addEventListener('scroll', invalidate, true);
    window.addEventListener('resize', invalidate);
    return () => { window.removeEventListener('scroll', invalidate, true); window.removeEventListener('resize', invalidate); };
  }, []);

  const syncPreview = useCallback(() => {
    const next = resolved.current;
    setPreview(previous => targetKey(previous.target) === targetKey(next.target) && previous.reason === next.reason ? previous : next);
  }, []);

  const collision = useCallback<CollisionDetection>(args => {
    // 浮层跟随真实指针，即使指针已经离开合法放置区域。
    if (args.pointerCoordinates) pointer.current = args.pointerCoordinates;
    const dragged = source.current;
    const controller = current.current;
    if (!dragged || !controller.schema) return [];
    let target = keyboardTarget.current;
    if (args.pointerCoordinates) {
      const point = args.pointerCoordinates;
      const rootElement = args.droppableContainers.find(entry => entry.id === listId(null))?.node.current;
      const viewport = root.current?.querySelector('.formbraid-designer-canvas > [data-slot="card-content"]');
      if (!rootElement || !viewport || !rectContains(viewport.getBoundingClientRect(), point) || !rectContains(rootElement.getBoundingClientRect(), point)) {
        resolved.current = emptyPreview; lastPoint.current = null; return [];
      }
      if (lastPoint.current?.x === point.x && lastPoint.current.y === point.y) {
        const previous = resolved.current;
        return previous.target && !previous.reason ? [{ id: targetId(previous.target) }] : [];
      }
      lastPoint.current = { x: point.x, y: point.y };
      const placeholder = root.current?.querySelector<HTMLElement>('.formbraid-designer-placeholder');
      if (placeholder && resolved.current.target && !resolved.current.reason && rectContains(placeholder.getBoundingClientRect(), point)) {
        return [{ id: targetId(resolved.current.target) }];
      }
      const lists = new Map<string | null, DragList>();
      for (const entry of args.droppableContainers) {
        const data = entry.data.current as ListData | NodeData | undefined;
        const element = entry.node.current;
        if (data?.kind === 'list' && element && !element.closest('[data-drag-preview-hidden="true"]')) {
          const axis = data.axis === 'grid' && getComputedStyle(element).display === 'grid' ? 'grid' : 'vertical';
          lists.set(data.parentId, { parentId: data.parentId, axis, rect: element.getBoundingClientRect(), items: [] });
        }
      }
      for (const entry of args.droppableContainers) {
        const data = entry.data.current as ListData | NodeData | undefined;
        const element = entry.node.current;
        if (data?.kind === 'node' && element && !element.closest('[data-drag-preview-hidden="true"]')) {
          lists.get(data.parentId)?.items.push({ id: data.nodeId, index: data.index, container: data.container, rect: element.getBoundingClientRect() });
        }
      }
      target = resolveDragTarget([...lists.values()], point, resolved.current.target);
    }
    const reason = target ? dropError(controller, dragged, target) : undefined;
    resolved.current = { target, reason };
    return target && !reason ? [{ id: targetId(target) }] : [];
  }, [placeholderId]);

  const followPointer = useCallback<Modifier>(({ transform }) => {
    const point = pointer.current;
    // 键盘沿用目标导航；指针浮层不读取脱流、重排后的源节点坐标。
    return point ? { x: point.x + 12 - sourceRect.current.left, y: point.y + 12 - sourceRect.current.top, scaleX: 1, scaleY: 1 } : transform;
  }, []);

  const keyboardCoordinates = useCallback<KeyboardCoordinateGetter>((event, { context }) => {
    const direction = ['ArrowDown', 'ArrowRight'].includes(event.code) ? 1 : ['ArrowUp', 'ArrowLeft'].includes(event.code) ? -1 : 0;
    const controller = current.current;
    const dragged = source.current;
    if (!direction || !context.collisionRect || !dragged || !controller.schema) return;
    event.preventDefault();
    const targets: DragTarget[] = [];
    const visit = (nodes: SchemaNode[], parentId: string | null) => {
      nodes.forEach((node, index) => {
        targets.push({ parentId, index, anchorId: node.id, intent: 'before' });
        if ('children' in node) visit(node.children, node.id);
      });
      targets.push({ parentId, index: nodes.length, anchorId: nodes.at(-1)?.id ?? null, intent: nodes.length ? 'after' : 'inside' });
    };
    visit(controller.schema.nodes, null);
    const legal = targets.filter(target => !dropError(controller, dragged, target));
    const previous = keyboardTarget.current;
    const index = previous ? legal.findIndex(target => target.parentId === previous.parentId && target.index === previous.index) : -1;
    const target = legal[index < 0 ? direction > 0 ? 0 : legal.length - 1 : index + direction];
    if (!target) return;
    const element = context.droppableContainers.get(targetId(target))?.node.current;
    if (!element) return;
    keyboardTarget.current = target;
    const rect = element.getBoundingClientRect();
    return { x: rect.left + rect.width / 2 - context.collisionRect.width / 2,
      y: (target.intent === 'before' ? rect.top + 2 : target.intent === 'after' ? rect.bottom - 2 : rect.top + rect.height / 2) - context.collisionRect.height / 2 };
  }, []);

  const clearRelease = useCallback((request: DropPreviewRequest) => setRelease(previous => previous === request ? null : previous), []);
  const queueDrop = (nodeId?: string) => {
    const dragged = source.current;
    const overlay = root.current?.querySelector<HTMLElement>('[data-drag-overlay="true"]');
    if (!dragged || !overlay || reducedMotion) return;
    const selector = dragged.kind === 'node' ? `[data-designer-node="${CSS.escape(dragged.nodeId)}"]` : `[data-palette-component="${CSS.escape(dragged.component)}"]`;
    const fallback = root.current?.querySelector<HTMLElement>(selector)?.getBoundingClientRect() ?? sourceRect.current;
    setRelease({ nodeId: nodeId ?? (dragged.kind === 'node' ? dragged.nodeId : undefined), component: dragged.component, title: dragged.title, from: overlay.getBoundingClientRect(), fallback });
  };

  const finish = () => {
    const dragged = source.current;
    const restoreFocus = keyboardDrag.current || dragged?.kind === 'node' && (document.activeElement === document.body || root.current?.contains(document.activeElement));
    if (restoreFocus && dragged) requestAnimationFrame(() => {
      const element = dragged.kind === 'node'
        ? nodeActionEntry(root.current?.querySelector(`[data-designer-node="${CSS.escape(dragged.nodeId)}"]`))
        : root.current?.querySelector<HTMLElement>(`[data-palette-component="${CSS.escape(dragged.component)}"]`);
      element?.focus({ preventScroll: true });
    });
    source.current = null; lastPoint.current = null; pointer.current = null; keyboardTarget.current = null; resolved.current = emptyPreview; setActive(null); setPreview(emptyPreview);
  };
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates, scrollBehavior: 'auto' }));
  // 实时占位已接管布局；源节点脱流不应触发库的回源滚动补偿。
  return <DndContext id={id} sensors={sensors} collisionDetection={collision} autoScroll={{ layoutShiftCompensation: false,
    canScroll: element => element === root.current?.querySelector('.formbraid-designer-canvas > [data-slot="card-content"]'),
  }} measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
    accessibility={{ restoreFocus: false, ...(container ? { container } : {}), screenReaderInstructions: { draggable: '按空格或回车开始拖动，方向键选择可用位置，再按空格或回车放下，Escape 取消。' },
      announcements: {
        onDragStart: ({ active }) => `开始拖动${(active.data.current as DragData).title}。`,
        onDragMove: () => resolved.current.reason ?? (resolved.current.target ? describeTarget(current.current, resolved.current.target) : '当前没有可用的放置位置。'),
        onDragOver: () => resolved.current.reason ?? (resolved.current.target ? describeTarget(current.current, resolved.current.target) : '当前没有可用的放置位置。'),
        onDragEnd: () => '已结束拖动，请以画布结果或配置诊断为准。',
        onDragCancel: () => '已取消拖动。',
      } }}
    onDragStart={({ active, activatorEvent }) => {
      const data = active.data.current as DragData;
      keyboardDrag.current = activatorEvent instanceof KeyboardEvent;
      pointer.current = activatorEvent instanceof PointerEvent ? { x: activatorEvent.clientX, y: activatorEvent.clientY } : null;
      source.current = data; startSchema.current = JSON.stringify(current.current.schema); lastPoint.current = null;
      const element = data.kind === 'node' ? root.current?.querySelector<HTMLElement>(`[data-designer-node="${CSS.escape(data.nodeId)}"]`)
        : root.current?.querySelector<HTMLElement>(`[data-palette-component="${CSS.escape(data.component)}"]`);
      if (element) sourceRect.current = element.getBoundingClientRect();
      const node = data.kind === 'node' ? current.current.index.get(data.nodeId)?.node : undefined;
      setRelease(null); setHeight(data.kind === 'node' ? sourceRect.current.height : 96); setWidth(sourceRect.current.width);
      setSpan(node?.component === 'grid-column' ? node.props?.span ?? 24 : 12); setActive(data);
      if (data.kind === 'node') {
        const entry = current.current.index.get(data.nodeId)!;
        const nodes = entry.parent && 'children' in entry.parent ? entry.parent.children : current.current.schema!.nodes;
        const target: DragTarget = { parentId: entry.parent?.id ?? null, index: nodes.findIndex(node => node.id === data.nodeId), anchorId: data.nodeId, intent: 'before' };
        resolved.current = { target, reason: undefined }; keyboardTarget.current = target;
        setPreview(resolved.current); current.current.select(data.nodeId);
      } else { resolved.current = emptyPreview; keyboardTarget.current = null; setPreview(emptyPreview); }
    }}
    onDragMove={syncPreview} onDragOver={syncPreview}
    onDragCancel={() => { queueDrop(); finish(); }}
    onDragEnd={() => {
      const dragged = source.current;
      const { target, reason } = resolved.current;
      let nodeId: string | undefined;
      if (dragged && target && !reason) {
        if (startSchema.current !== JSON.stringify(current.current.schema)) current.current.reportError('拖动期间表单已变更，请重新拖动。');
        else if (dragged.kind === 'palette') nodeId = current.current.add(dragged.component, target);
        else if (current.current.move(dragged.nodeId, target)) nodeId = dragged.nodeId;
      }
      queueDrop(nodeId); finish();
    }}>
    <DesignerControllerContext.Provider value={designer}><DesignerDrag.Provider value={{ ...preview, active, height, width, span, placeholderId, reducedMotion, settlingNodeId: release?.nodeId }}>{children}</DesignerDrag.Provider></DesignerControllerContext.Provider>
    {container && createPortal(<><DragOverlay dropAnimation={null} modifiers={[followPointer]} style={{ left: sourceRect.current.left, top: sourceRect.current.top, width: 'max-content', height: 'auto', pointerEvents: 'none' }} {...(reducedMotion ? { transition: 'none' } : {})}>{active ? <div className="formbraid-designer-drag-preview" data-drag-overlay="true" aria-hidden="true"><ComponentIcon component={active.component} />{active.title}</div> : null}</DragOverlay>
      {release && <DropPreview request={release} container={container} reducedMotion={reducedMotion} onComplete={clearRelease} />}</>, container)}
  </DndContext>;
}
