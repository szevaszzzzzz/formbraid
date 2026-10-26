import { useLayoutEffect, useRef } from 'react';
import { getClientRect } from '@dnd-kit/core';
import { ComponentIcon } from '../components/component-icon';
import { dragTransition } from './drag-context';
import type { DropPreviewRequest } from './drag-context';

/** 独立退出浮层避免 dnd kit 的默认落位流程将长画布滚回源按钮。 */
export function DropPreview({ request, container, reducedMotion, onComplete }: { request: DropPreviewRequest; container: HTMLElement; reducedMotion: boolean; onComplete: (request: DropPreviewRequest) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (reducedMotion) { onComplete(request); return; }
    let animation: Animation | undefined;
    const frame = requestAnimationFrame(() => {
      const element = ref.current;
      if (!element) return;
      const node = request.nodeId ? container.querySelector<HTMLElement>(`[data-designer-node="${CSS.escape(request.nodeId)}"]`) : null;
      const target = node ? getClientRect(node, { ignoreTransform: true }) : request.fallback;
      animation = element.animate([{ transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: `translate3d(${target.left - request.from.left}px, ${target.top - request.from.top}px, 0)`, opacity: 0 }],
      { ...dragTransition, fill: 'forwards' });
      void animation.finished.then(() => onComplete(request), () => {});
    });
    return () => { cancelAnimationFrame(frame); animation?.cancel(); };
  }, [request, container, reducedMotion, onComplete]);
  return <div ref={ref} className="formbraid-designer-drag-preview" data-drag-release="true" aria-hidden="true"
    style={{ position: 'fixed', left: request.from.left, top: request.from.top, width: request.from.width, pointerEvents: 'none', zIndex: 999 }}>
    <ComponentIcon component={request.component} />{request.title}
  </div>;
}
