/** JSON 字符串保证历史快照不被宿主或后续操作改写。 */
export interface HistorySnapshot { json: string; selectedId: string | null }
export interface HistoryMerge { key: string; at: number }
export interface HistoryState { past: HistorySnapshot[]; future: HistorySnapshot[]; lastMerge: HistoryMerge | null }
export interface PendingEdit extends HistoryState {
  from: HistorySnapshot;
  to: HistorySnapshot;
  selectionEpoch: number;
  replay: boolean;
}
export type HistoryAction = 'edit' | 'load' | 'undo' | 'redo';
const limit = 100;
export const HISTORY_MERGE_WINDOW_MS = 800;

export function planHistory(
  state: HistoryState,
  from: HistorySnapshot,
  to: HistorySnapshot,
  action: HistoryAction,
  selectionEpoch: number,
  mergeKey?: string,
  now = Date.now(),
): PendingEdit {
  if (action === 'undo') return { from, to, selectionEpoch, replay: true, lastMerge: null,
    past: state.past.slice(0, -1), future: [...state.future, from].slice(-limit) };
  if (action === 'redo') return { from, to, selectionEpoch, replay: true, lastMerge: null,
    past: [...state.past, from].slice(-limit), future: state.future.slice(0, -1) };
  if (action === 'edit' && mergeKey !== undefined && state.lastMerge !== null
    && state.lastMerge.key === mergeKey && now - state.lastMerge.at <= HISTORY_MERGE_WINDOW_MS
    && state.past.length > 0 && state.future.length === 0) {
    if (state.past.at(-1)?.json === to.json) {
      return { from, to, selectionEpoch, replay: false, past: state.past.slice(0, -1), future: [], lastMerge: null };
    }
    return { from, to, selectionEpoch, replay: false, past: state.past, future: [], lastMerge: { key: mergeKey, at: now } };
  }
  return {
    from, to, selectionEpoch, replay: action === 'load',
    past: [...state.past, from].slice(-limit), future: [],
    lastMerge: action === 'edit' && mergeKey !== undefined ? { key: mergeKey, at: now } : null,
  };
}
