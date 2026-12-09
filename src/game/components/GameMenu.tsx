import { useRef } from 'react'
import type { Party } from '../turn'
import { ScoreDialog } from './ScoreDialog'
import { TeamToken } from './TeamToken'
import '../../styles/menu.css'

const balanceFormat = new Intl.NumberFormat('ru')

interface GameMenuProps {
  party: Party
  onUndo: () => void
  onRestart: () => void
  onHome: () => void
}

export function GameMenu({ party, onUndo, onRestart, onHome }: GameMenuProps) {
  const menu = useRef<HTMLButtonElement>(null)
  const menuPopover = useRef<HTMLDivElement>(null)
  const scores = useRef<HTMLDialogElement>(null)

  return (
    <header className="game-toolbar">
      <ul className="team-balances" aria-label="Команды и баланс">
        {party.config.teams.map((team, index) => (
          <li key={index}>
            <span className="team-chip" aria-current={party.current === index ? 'true' : undefined}
              aria-label={`${team.name}, баланс ${balanceFormat.format(party.progress[index].balance)} кислинок`}>
              <TeamToken team={team} index={index} />
              <span className="chip-name">{team.name}</span>
              <strong>{balanceFormat.format(party.progress[index].balance)}</strong>
            </span>
          </li>
        ))}
      </ul>
      <button ref={menu} type="button" className="menu-trigger" popoverTarget="game-menu">Меню</button>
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
      <ScoreDialog party={party} dialogRef={scores} onClose={() => menu.current?.focus()} />
    </header>
  )
}
