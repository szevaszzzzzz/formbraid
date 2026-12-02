import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button } from '@myformbraid/renderer/ui';

/** 折叠只隐藏正文；历史回放仅重建编辑控件，不重置分组状态。 */
export function PropertyGroup({ title, badge, defaultOpen = false, resetKey, children }: {
  title: string; badge?: string | undefined; defaultOpen?: boolean; resetKey: number; children: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  return <section className="formbraid-designer-property-group" aria-labelledby={`${id}-heading`}>
    <h3 id={`${id}-heading`} className="formbraid-designer-property-heading">
      <Button variant="ghost" className="formbraid-designer-property-toggle" aria-expanded={open} aria-controls={`${id}-body`}
        onClick={() => setOpen(current => !current)}>
        <span>{title}</span>
        <span className="formbraid-designer-property-toggle-end">
          {badge && !open && <span className="formbraid-designer-property-toggle-meta">{badge}</span>}
          <ChevronDown aria-hidden="true" />
        </span>
      </Button>
    </h3>
    <div id={`${id}-body`} hidden={!open} className="formbraid-designer-property-body">
      <div key={resetKey} className="formbraid-designer-stack">{children}</div>
    </div>
  </section>;
}

export function PropertySection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return <section className="formbraid-designer-property-section" aria-labelledby={id}>
    <h3 id={id} className="formbraid-designer-property-heading">{title}</h3>
    <div className="formbraid-designer-stack">{children}</div>
  </section>;
}

export function PropertyRow({ label, htmlFor, inline = true, alignStart = false, hideLabel = false, children, message }: {
  label: string; htmlFor: string; inline?: boolean; alignStart?: boolean; hideLabel?: boolean; children: ReactNode; message?: ReactNode;
}) {
  const rowClass = inline && !hideLabel
    ? `formbraid-designer-property formbraid-designer-property-inline${alignStart ? ' formbraid-designer-property-start' : ''}`
    : 'formbraid-designer-property';
  return <div className={rowClass}>
    <label htmlFor={htmlFor} className={hideLabel ? 'formbraid-designer-visually-hidden' : 'formbraid-designer-property-label'}>{label}</label>
    <div className="formbraid-designer-property-control">{children}</div>
    {message && <div className="formbraid-designer-property-message">{message}</div>}
  </div>;
}
