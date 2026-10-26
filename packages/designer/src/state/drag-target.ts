export interface DragPoint {
  x: number
  y: number
}

export interface DragRect {
  left: number
  top: number
  width: number
  height: number
}

export interface DragItem {
  id: string
  index: number
  rect: DragRect
  container: boolean
}

export interface DragList {
  parentId: string | null
  rect: DragRect
  axis: 'vertical' | 'grid'
  items: DragItem[]
}

export interface DragTarget {
  parentId: string | null
  index: number
  anchorId: string | null
  intent: 'before' | 'after' | 'inside'
}

const HYSTERESIS = 8

function contains(rect: DragRect, point: DragPoint): boolean {
  return point.x >= rect.left && point.x <= rect.left + Math.max(0, rect.width)
    && point.y >= rect.top && point.y <= rect.top + Math.max(0, rect.height)
}

function distanceSquared(rect: DragRect, point: DragPoint): number {
  const dx = Math.max(rect.left - point.x, 0, point.x - rect.left - Math.max(0, rect.width))
  const dy = Math.max(rect.top - point.y, 0, point.y - rect.top - Math.max(0, rect.height))
  return dx * dx + dy * dy
}

function nearestItem(items: readonly DragItem[], point: DragPoint): DragItem | undefined {
  let nearest: DragItem | undefined
  let distance = Infinity
  let centerDistance = Infinity
  for (const item of items) {
    const nextDistance = distanceSquared(item.rect, point)
    const dx = point.x - item.rect.left - Math.max(0, item.rect.width) / 2
    const dy = point.y - item.rect.top - Math.max(0, item.rect.height) / 2
    const nextCenterDistance = dx * dx + dy * dy
    if (nextDistance < distance || (nextDistance === distance && nextCenterDistance < centerDistance)) {
      nearest = item
      distance = nextDistance
      centerDistance = nextCenterDistance
    }
  }
  return nearest
}

function siblingTarget(list: DragList, item: DragItem, intent: 'before' | 'after'): DragTarget {
  return {
    parentId: list.parentId,
    index: item.index + (intent === 'after' ? 1 : 0),
    anchorId: item.id,
    intent,
  }
}

function leafTarget(list: DragList, item: DragItem, point: DragPoint, previous?: DragTarget | null): DragTarget {
  const { rect } = item
  const horizontal = list.axis === 'grid' && point.y >= rect.top && point.y <= rect.top + Math.max(0, rect.height)
  const offset = horizontal
    ? point.x - rect.left - Math.max(0, rect.width) / 2
    : point.y - rect.top - Math.max(0, rect.height) / 2
  let intent: 'before' | 'after' = offset < 0 ? 'before' : 'after'
  if (previous?.parentId === list.parentId && previous.anchorId === item.id
    && previous.intent !== 'inside' && (list.axis !== 'grid' || horizontal)
    && Math.abs(offset) <= HYSTERESIS) {
    intent = previous.intent
  }
  return siblingTarget(list, item, intent)
}

function isWithinList(lists: readonly DragList[], parentId: string | null, ancestorId: string): boolean {
  const visited = new Set<string>()
  while (parentId !== null && !visited.has(parentId)) {
    if (parentId === ancestorId) return true
    visited.add(parentId)
    const owner = lists.find((list) => list.items.some((item) => item.id === parentId))
    parentId = owner?.parentId ?? null
  }
  return false
}

function containerIntent(
  lists: readonly DragList[],
  list: DragList,
  item: DragItem,
  point: DragPoint,
  previous?: DragTarget | null,
): 'before' | 'after' | 'inside' {
  const { rect } = item
  const horizontal = list.axis === 'grid' && point.y >= rect.top && point.y <= rect.top + Math.max(0, rect.height)
  const size = Math.max(0, horizontal ? rect.width : rect.height)
  const offset = horizontal ? point.x - rect.left : point.y - rect.top
  const band = Math.min(24, size / 4)
  const fromStart = offset - band
  const fromEnd = offset - size + band
  if (previous?.parentId === list.parentId && previous.anchorId === item.id) {
    if (previous.intent === 'before' && Math.abs(fromStart) <= HYSTERESIS) return 'before'
    if (previous.intent === 'after' && Math.abs(fromEnd) <= HYSTERESIS) return 'after'
  }
  if (previous && isWithinList(lists, previous.parentId, item.id)
    && (Math.abs(fromStart) <= HYSTERESIS || Math.abs(fromEnd) <= HYSTERESIS)) {
    return 'inside'
  }
  if (fromStart < 0) return 'before'
  if (fromEnd > 0) return 'after'
  return 'inside'
}

function resolveList(
  lists: readonly DragList[],
  list: DragList,
  point: DragPoint,
  visited: Set<DragList>,
  previous?: DragTarget | null,
): DragTarget {
  const inside: DragTarget = { parentId: list.parentId, index: 0, anchorId: null, intent: 'inside' }
  if (visited.has(list)) return inside
  visited.add(list)

  const item = nearestItem(list.items, point)
  if (!item) return inside
  const childList = item.container && contains(item.rect, point)
    ? lists.find((child) => child.parentId === item.id)
    : undefined
  if (!childList) return leafTarget(list, item, point, previous)

  const intent = containerIntent(lists, list, item, point, previous)
  if (intent !== 'inside') return siblingTarget(list, item, intent)
  return resolveList(lists, childList, point, visited, previous)
}

export function resolveDragTarget(
  lists: readonly DragList[],
  point: DragPoint,
  previous?: DragTarget | null,
): DragTarget | null {
  const root = lists.find((list) => list.parentId === null)
  if (!root || !contains(root.rect, point)) return null
  return resolveList(lists, root, point, new Set(), previous)
}
