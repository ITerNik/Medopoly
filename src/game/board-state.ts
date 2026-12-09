import { chanceCategories, tiles } from './board-data'
import { corners } from './party-data'

export const gameLocation = new URL(import.meta.env.BASE_URL, document.baseURI).pathname

export const route = corners.flatMap((corner, index) => [
  corner,
  ...tiles.slice(index * 8, index * 8 + 8),
])

export function movePath(cell: number, steps: number) {
  const start = route.findIndex(entry => entry.id === cell)
  return Array.from({ length: steps + 1 }, (_, step) => route[(start + step) % route.length])
}

export function cellLabel(cell: number): string {
  const corner = corners.find(entry => entry.id === cell)
  const tile = tiles.find(entry => entry.id === cell)
  return corner?.label ?? (tile?.kind === 'city' ? tile.label.replace('\n', ' ') : 'Случайности')
}

export function randomCategory() {
  return chanceCategories[Math.floor(Math.random() * chanceCategories.length)]
}
