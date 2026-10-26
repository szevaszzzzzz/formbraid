import { CalendarDays, ChevronsUpDown, CircleDot, Columns2, Hash, LayoutGrid, ListChecks, PanelTop, Puzzle, Rows3, SeparatorHorizontal, TextAlignStart, TextCursorInput, ToggleLeft, Type } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  'text-input': TextCursorInput,
  'text-area': TextAlignStart,
  'number-input': Hash,
  'radio-group': CircleDot,
  'checkbox-group': ListChecks,
  select: ChevronsUpDown,
  toggle: ToggleLeft,
  'date-picker': CalendarDays,
  grid: LayoutGrid,
  'grid-column': Columns2,
  card: PanelTop,
  repeater: Rows3,
  text: Type,
  divider: SeparatorHorizontal,
};

export function ComponentIcon({ component }: { component: string }) {
  const Icon = icons[component] ?? Puzzle;
  return <Icon aria-hidden="true" />;
}
