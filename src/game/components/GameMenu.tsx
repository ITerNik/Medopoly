import { useRef } from 'react'
import { House, Menu, RotateCcw, Trophy, Undo2 } from 'lucide-react'
import type { Party } from '../turn'
import { ScoreDialog } from './ScoreDialog'
import '../../styles/menu.css'

interface GameMenuProps {
  party: Party
  moving: boolean
  onUndo: () => void
  onRestart: () => void
  onHome: () => void
  onShowResults: () => void
}

export function GameMenu({ party, moving, onUndo, onRestart, onHome, onShowResults }: GameMenuProps) {
  const menu = useRef<HTMLButtonElement>(null)
  const menuPopover = useRef<HTMLDivElement>(null)
  const scores = useRef<HTMLDialogElement>(null)

  return (
    <header className="game-toolbar">
      <button ref={menu} type="button" className="menu-trigger" popoverTarget="game-menu" disabled={moving}>
        <Menu aria-hidden="true" />Меню
      </button>
      <div ref={menuPopover} id="game-menu" className="game-menu" popover="auto">
        <button type="button" onClick={() => {
          menuPopover.current?.hidePopover()
          menu.current?.focus()
          scores.current?.showModal()
        }}><Trophy aria-hidden="true" />Очки команд</button>
        <button type="button" disabled={!party.undo} popoverTarget="game-menu" popoverTargetAction="hide"
          onClick={onUndo}><Undo2 aria-hidden="true" />Отменить последний ход</button>
        <button type="button" popoverTarget="game-menu" popoverTargetAction="hide" onClick={onRestart}>
          <RotateCcw aria-hidden="true" />Начать заново
        </button>
        <button type="button" popoverTarget="game-menu" popoverTargetAction="hide" onClick={onHome}>
          <House aria-hidden="true" />Выйти на главную
        </button>
      </div>
      <ScoreDialog party={party} dialogRef={scores} onClose={() => menu.current?.focus()} onShowResults={onShowResults} />
    </header>
  )
}
