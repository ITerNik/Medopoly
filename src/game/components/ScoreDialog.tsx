import type { Ref } from 'react'
import { X } from 'lucide-react'
import { monopolyMultiplier, teamScores } from '../scoring'
import type { Party } from '../turn'
import { TeamToken } from './TeamToken'

const numberFormat = new Intl.NumberFormat('ru')

export function ScoreDialog({ party, dialogRef, onClose }: {
  party: Party
  dialogRef: Ref<HTMLDialogElement>
  onClose: () => void
}) {
  const scores = teamScores(party)

  return (
    <dialog ref={dialogRef} className="turn-panel score-dialog" aria-labelledby="score-title" onClose={onClose}>
      <header className="turn-heading">
        <h2 id="score-title">Очки команд</h2>
        <button type="button" className="session-button secondary turn-dismiss" aria-label="Закрыть таблицу очков"
          onClick={event => event.currentTarget.closest('dialog')?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <p className="score-rule">Очки равны базовой цене городов. Если команда собрала весь цвет, каждый город этого цвета даёт ×{numberFormat.format(monopolyMultiplier)}.</p>
      <div className="score-table-scroll">
        <table className="score-table">
          <thead>
            <tr>
              <th scope="col">Команда</th>
              <th scope="col">Города</th>
              <th scope="col">Монополии</th>
              <th scope="col">Очки</th>
            </tr>
          </thead>
          <tbody>
            {scores.map(({ team, index, cities, monopolies, points }) => (
              <tr key={index}>
                <th scope="row"><span className="score-team"><TeamToken team={team} index={index} />{team.name}</span></th>
                <td>{cities}</td>
                <td>{monopolies}</td>
                <td><strong>{numberFormat.format(points)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </dialog>
  )
}
