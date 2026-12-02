import { createStore } from 'zustand/vanilla';
import type { Diagnostic } from '@myformbraid/core';
import type { HistoryState } from './history';

interface DesignerState extends HistoryState {
  selectedId: string | null;
  errors: Diagnostic[];
  selectionEpoch: number;
  inspectorEpoch: number;
}

/** 当前 Schema 来自宿主；本实例保存界面状态和已接受修改的历史快照。 */
export function createDesignerStore() {
  return createStore<DesignerState>()(() => ({
    selectedId: null, errors: [], past: [], future: [], lastMerge: null, selectionEpoch: 0, inspectorEpoch: 0,
  }));
}
