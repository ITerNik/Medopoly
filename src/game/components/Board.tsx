import type { CSSProperties } from 'react'
import { owners, tiles } from '../board-data'
import type { Tile } from '../board-data'
import { chanceFace, ownerIndex } from '../board-state'
import type { BoardCells } from '../board-state'
import { Corners } from './Corners'
import { Chance, City } from './Tiles'
import '../../styles/board.css'

interface BoardProps {
  cells: BoardCells
  onActivate: (tile: Tile) => void
}

export function Board({ cells, onActivate }: BoardProps) {
  return (
    <main className="board-viewport" aria-labelledby="board-title">
      <div className="board" data-node-id="444:34">
        <div className="board-backdrop" aria-hidden="true" />
        <h1 className="board-title" id="board-title">Мёдополия</h1>
        {tiles.map(tile => {
          const value = cells[tile.id]
          const activate = () => onActivate(tile)
          const style: CSSProperties & { '--slot': number } = { '--slot': tile.slot }
          return (
            <div key={tile.id} className={`tile-slot ${tile.edge}`} style={style}>
              {tile.kind === 'city'
                ? <City tile={tile} owner={owners[ownerIndex(value)]} onActivate={activate} />
                : <Chance tile={tile} activeFace={chanceFace(value)} onActivate={activate} />}
            </div>
          )
        })}
        <Corners />
      </div>
    </main>
  )
}
