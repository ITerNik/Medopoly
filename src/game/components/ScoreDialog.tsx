import type { Ref } from 'react'
import { X } from 'lucide-react'
import { balanceMultiplier, monopolyMultiplier, teamScores } from '../scoring'
import type { Party } from '../turn'
import { TeamToken } from './TeamToken'

const numberFormat = new Intl.NumberFormat('ru')

export function ScoreDialog({ party, dialogRef, onClose, onShowResults }: {
  party: Party
  dialogRef: Ref<HTMLDialogElement>
  onClose: () => void
  onShowResults: () => void
}) {
  const scores = teamScores(party)
  const tied = scores[0].points === scores[1]?.points

  return (
    <dialog ref={dialogRef} className="turn-panel score-dialog" aria-labelledby="score-title" onClose={onClose}>
      <header className="turn-heading">
        <h2 id="score-title">Очки команд</h2>
        <button type="button" className="session-button secondary turn-dismiss" aria-label="Закрыть таблицу очков"
          onClick={event => event.currentTarget.closest('dialog')?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <p className="score-rule">В итог входят базовые цены городов и баланс кислинок ×{numberFormat.format(balanceMultiplier)}. Полный цвет даёт ×{numberFormat.format(monopolyMultiplier)} за каждый город этого цвета.</p>
      <div className="score-table-scroll">
        <table className="score-table">
          <thead>
            <tr>
              <th scope="col">Команда</th>
              <th className="score-property-count" scope="col">Города</th>
              <th className="score-property-count" scope="col">Монополии</th>
              <th scope="col">Кислинки</th>
              <th scope="col">Итого</th>
            </tr>
          </thead>
          <tbody>
            {scores.map(({ team, index, balance, cities, monopolies, points }) => (
              <tr key={index}>
                <th scope="row">
                  <span className="score-team"><TeamToken team={team} index={index} />{team.name}</span>
                  <small className="score-property-summary">Города: {cities} · Монополии: {monopolies}</small>
                </th>
                <td className="score-property-count">{cities}</td>
                <td className="score-property-count">{monopolies}</td>
                <td>{numberFormat.format(balance)}</td>
                <td><strong>{numberFormat.format(points)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="session-button primary score-results" onClick={onShowResults}>
        {tied ? 'Показать победителей' : 'Показать победителя'}
      </button>
    </dialog>
  )
}
