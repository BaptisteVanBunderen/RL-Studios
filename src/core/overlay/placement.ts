import type { Position } from '../packs/manifest'

export interface Size {
  width: number
  height: number
}

export interface Rect extends Size {
  x: number
  y: number
}

export function scaledSize(size: Size, scale: number): Size {
  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale))
  }
}

export function placeInArea(position: Position, size: Size, area: Rect): Rect {
  const { anchor, x: dx, y: dy } = position

  const horizontal = anchor.includes('left') ? 'start' : anchor.includes('right') ? 'end' : 'middle'
  const vertical = anchor.startsWith('top')
    ? 'start'
    : anchor.startsWith('bottom')
      ? 'end'
      : 'middle'

  const x = axis(horizontal, area.x, area.width, size.width, dx)
  const y = axis(vertical, area.y, area.height, size.height, dy)

  return {
    x: clamp(Math.round(x), area.x, area.x + Math.max(0, area.width - size.width)),
    y: clamp(Math.round(y), area.y, area.y + Math.max(0, area.height - size.height)),
    width: size.width,
    height: size.height
  }
}

function axis(
  side: 'start' | 'end' | 'middle',
  origin: number,
  length: number,
  size: number,
  offset: number
): number {
  if (side === 'start') return origin + offset
  if (side === 'end') return origin + length - size - offset
  return origin + (length - size) / 2 + offset
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function diffKeys(
  open: Iterable<string>,
  wanted: Iterable<string>
): { toOpen: string[]; toClose: string[] } {
  const openSet = new Set(open)
  const wantedSet = new Set(wanted)
  return {
    toOpen: [...wantedSet].filter((key) => !openSet.has(key)),
    toClose: [...openSet].filter((key) => !wantedSet.has(key))
  }
}

export function offsetFromPosition(
  anchor: Position['anchor'],
  desired: { x: number; y: number },
  size: Size,
  area: Rect
): Position {
  const horizontal = anchor.includes('left') ? 'start' : anchor.includes('right') ? 'end' : 'middle'
  const vertical = anchor.startsWith('top')
    ? 'start'
    : anchor.startsWith('bottom')
      ? 'end'
      : 'middle'

  const x = clamp(Math.round(desired.x), area.x, area.x + Math.max(0, area.width - size.width))
  const y = clamp(Math.round(desired.y), area.y, area.y + Math.max(0, area.height - size.height))

  return {
    anchor,
    x: inverseAxis(horizontal, area.x, area.width, size.width, x),
    y: inverseAxis(vertical, area.y, area.height, size.height, y)
  }
}

function inverseAxis(
  side: 'start' | 'end' | 'middle',
  origin: number,
  length: number,
  size: number,
  position: number
): number {
  if (side === 'start') return Math.round(position - origin)
  if (side === 'end') return Math.round(origin + length - size - position)
  return Math.floor(position - (origin + (length - size) / 2))
}
