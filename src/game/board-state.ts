import { chanceCategories, tiles } from './board-data'
import type { ChanceFace, OwnerIndex, Tile } from './board-data'

export type BoardCells = Partial<Record<number, OwnerIndex | ChanceFace>>

const storageKey = `medopoliya:board:v1:${new URL(import.meta.env.BASE_URL, document.baseURI).pathname}`

export function readBoard(): BoardCells {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw === null) return {}

    const saved: unknown = JSON.parse(raw)
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}

    const values = saved as Record<number, unknown>
    const cells: BoardCells = {}
    for (const tile of tiles) {
      const value = values[tile.id]
      if (value !== undefined) {
        cells[tile.id] = tile.kind === 'city' ? ownerIndex(value) : chanceFace(value)
      }
    }
    return cells
  } catch {
    return {}
  }
}

export function saveBoard(cells: BoardCells) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(cells))
  } catch {
    // Keep the game playable when browser storage is unavailable.
  }
}

export function ownerIndex(value: unknown): OwnerIndex {
  return value === 1 || value === 2 ? value : 0
}

export function chanceFace(value: unknown): ChanceFace {
  return chanceCategories.find(category => category === value) ?? 'secret'
}

const nextOwnerIndex = [1, 2, 0] as const

export function nextValue(tile: Tile, current: BoardCells[number]): OwnerIndex | ChanceFace {
  if (tile.kind === 'city') return nextOwnerIndex[ownerIndex(current)]
  if (chanceFace(current) !== 'secret') return 'secret'
  return chanceCategories[Math.floor(Math.random() * chanceCategories.length)]
}
