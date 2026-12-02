import { useEffect, useState } from 'react';
import type { Device } from '@myformbraid/core';
import type { FormRendererProps } from '../types/renderer';

export function useDevice(container: HTMLElement | null, device: FormRendererProps['device'], breakpoint: number): Device {
  const [measured, setMeasured] = useState<Device>('desktop');
  useEffect(() => {
    if (!container || (device && device !== 'auto')) return;
    const update = () => {
      const width = container.getBoundingClientRect().width;
      if (width > 0) setMeasured(width < breakpoint ? 'mobile' : 'desktop');
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(container);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [container, device, breakpoint]);
  return device && device !== 'auto' ? device : measured;
}
