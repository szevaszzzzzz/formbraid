import { useState } from 'react';
import type { ComponentProps } from 'react';
import { PortalContainer } from './portal-container';

/** 通用 UI 的主题作用域与实例内弹层容器，不持有表单状态。 */
export function UiRoot({ className = '', children, ...props }: ComponentProps<'div'>) {
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  return <div className={`formbraid ${className}`} {...props}>
    <PortalContainer.Provider value={portal}>
      {children}
      <div ref={setPortal} className="formbraid-portal" />
    </PortalContainer.Provider>
  </div>;
}
