import { useEffect, useRef } from 'react'
import type { Party } from '../turn'
import { TeamToken } from './TeamToken'

const balanceFormat = new Intl.NumberFormat('ru')
const currencyIcon = `${import.meta.env.BASE_URL}assets/swirl-white.svg`

export function TeamSidebar({ party }: { party: Party }) {
  const activeTeam = useRef<HTMLLIElement>(null)

  useEffect(() => {
    activeTeam.current?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  }, [party.current])

  return (
    <aside className="team-sidebar" aria-labelledby="team-sidebar-title">
      <header className="team-sidebar-heading">
        <h2 id="team-sidebar-title">Команды</h2>
        <span className="turn-number" role="status">Ход {balanceFormat.format(party.turnNumber)}</span>
      </header>
      <ul className="team-balances">
        {party.config.teams.map((team, index) => {
          const current = index === party.current
          return (
            <li className="team-chip" key={index} ref={current ? activeTeam : undefined}
              aria-current={current ? 'true' : undefined}>
              <TeamToken team={team} index={index} />
              <div className="chip-details">
                <strong className="chip-name">{team.name}</strong>
                <span className="chip-balance" key={party.progress[index].balance}>
                  <strong>{balanceFormat.format(party.progress[index].balance)}</strong>
                  <img src={currencyIcon} alt="кислинок" />
                </span>
                {current && <span className="chip-turn">Ходит</span>}
                {party.progress[index].dietAttempts !== null && <span className="chip-turn">На диете</span>}
              </div>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
