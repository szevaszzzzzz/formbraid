import { createStore } from 'zustand/vanilla';
import type { Diagnostic } from '@formbraid/core';

interface DesignerState {
  selectedId: string | null;
  errors: Diagnostic[];
}

/** 只保存本实例的界面状态；受控 Schema 始终来自宿主。 */
export function createDesignerStore() {
  return createStore<DesignerState>()(() => ({ selectedId: null, errors: [] }));
}
