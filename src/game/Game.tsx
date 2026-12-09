import { useState } from 'react'
import { nextValue, readBoard, saveBoard } from './board-state'
import type { BoardCells } from './board-state'
import { Board } from './components/Board'
import { GameMenu } from './components/GameMenu'

export function Game() {
  const [cells, setCells] = useState(readBoard)

  function updateBoard(next: BoardCells) {
    saveBoard(next)
    setCells(next)
  }

  return (
    <>
      <GameMenu onRestart={() => updateBoard({})} />
      <Board
        cells={cells}
        onActivate={tile => updateBoard({ ...cells, [tile.id]: nextValue(tile, cells[tile.id]) })}
      />
    </>
  )
}
