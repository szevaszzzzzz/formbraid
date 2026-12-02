import { useLayoutEffect, useState } from 'react';
import type { Device } from '@myformbraid/core';

/** 跟随设计器三栏/单栏布局，避免每个窄列里的字段分别切换终端。 */
export function useCanvasDevice(element: HTMLElement | null): Device {
  const [device, setDevice] = useState<Device>('desktop');
  useLayoutEffect(() => {
    if (!element) return;
    const update = () => setDevice(getComputedStyle(element).getPropertyValue('--formbraid-designer-device').trim() === 'mobile' ? 'mobile' : 'desktop');
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(element.closest('.formbraid-designer') ?? element);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [element]);
  return device;
}
