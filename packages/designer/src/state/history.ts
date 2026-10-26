/** JSON 字符串保证历史快照不被宿主或后续操作改写。 */
export interface HistorySnapshot { json: string; selectedId: string | null }
export interface HistoryState { past: HistorySnapshot[]; future: HistorySnapshot[] }
export interface PendingEdit extends HistoryState {
  from: HistorySnapshot;
  to: HistorySnapshot;
  selectionEpoch: number;
  replay: boolean;
}
export type HistoryAction = 'edit' | 'load' | 'undo' | 'redo';
const limit = 100;

export function planHistory(state: HistoryState, from: HistorySnapshot, to: HistorySnapshot, action: HistoryAction, selectionEpoch: number): PendingEdit {
  if (action === 'undo') return { from, to, selectionEpoch, replay: true,
    past: state.past.slice(0, -1), future: [...state.future, from].slice(-limit) };
  if (action === 'redo') return { from, to, selectionEpoch, replay: true,
    past: [...state.past, from].slice(-limit), future: state.future.slice(0, -1) };
  return { from, to, selectionEpoch, replay: action === 'load', past: [...state.past, from].slice(-limit), future: [] };
}
