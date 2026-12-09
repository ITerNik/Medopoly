import { useRef, useState } from 'react'
import { BookOpen, House, Menu, RotateCcw, Trophy, Undo2, Volume2, VolumeX } from 'lucide-react'
import { isSoundEnabled, setSoundEnabled } from '../game-sound'
import type { Party } from '../turn'
import { RulesDialog } from './RulesDialog'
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
  const rules = useRef<HTMLDialogElement>(null)
  const [sound, setSound] = useState(isSoundEnabled)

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
        <button type="button" aria-haspopup="dialog" onClick={() => {
          menuPopover.current?.hidePopover()
          rules.current?.showModal()
        }}>
          <BookOpen aria-hidden="true" />Правила игры
        </button>
        <button type="button" aria-pressed={sound} onClick={() => {
          setSoundEnabled(!sound)
          setSound(!sound)
        }}>
          {sound ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          Звук <span className="menu-sound-state" aria-hidden="true">{sound ? 'Вкл.' : 'Выкл.'}</span>
        </button>
      </div>
      <ScoreDialog party={party} dialogRef={scores} onClose={() => menu.current?.focus()} onShowResults={onShowResults} />
      <RulesDialog cardSet={party.config.cardSet} dialogRef={rules} onClose={() => menu.current?.focus()} />
    </header>
  )
}
