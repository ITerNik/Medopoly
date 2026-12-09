import { useRef } from 'react'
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
      <button ref={menu} type="button" className="menu-trigger" popoverTarget="game-menu" disabled={moving}>Меню</button>
      <div ref={menuPopover} id="game-menu" className="game-menu" popover="auto">
        <button type="button" onClick={() => {
          menuPopover.current?.hidePopover()
          menu.current?.focus()
          scores.current?.showModal()
        }}>Очки команд</button>
        <button type="button" disabled={!party.undo} popoverTarget="game-menu" popoverTargetAction="hide"
          onClick={onUndo}>Отменить последний ход</button>
        <button type="button" popoverTarget="game-menu" popoverTargetAction="hide" onClick={onRestart}>Начать заново</button>
        <button type="button" popoverTarget="game-menu" popoverTargetAction="hide" onClick={onHome}>Выйти на главную</button>
      </div>
      <ScoreDialog party={party} dialogRef={scores} onClose={() => menu.current?.focus()} onShowResults={onShowResults} />
    </header>
  )
}
