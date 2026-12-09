import { useState } from 'react'
import { Dice1, Dice2, Dice3, Dice4, Dice5, Dice6 } from 'lucide-react'
import { playGameSound } from '../game-sound'
import type { DicePair } from '../turn'
import { ArcadeBurst } from './ArcadeBurst'

const faces = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6]

export function MoveDice({ onMove, onPaidMove, submitLabel = 'Передвинуть фишку' }: {
  onMove: (dice: DicePair) => void
  onPaidMove?: (dice: DicePair) => void
  submitLabel?: string
}) {
  const [dice, setDice] = useState<DicePair>([1, 1])
  const [lastRotated, setLastRotated] = useState<number | null>(null)

  function rotate(index: number, direction: number) {
    playGameSound('dice')
    setLastRotated(index)
    setDice(([first, second]) => {
      const current = index === 0 ? first : second
      const next = ((current - 1 + direction + faces.length) % faces.length) + 1
      return index === 0 ? [next, second] : [first, next]
    })
  }

  return (
    <form className="step-form" onSubmit={event => {
      event.preventDefault()
      onMove(dice)
    }}>
      <p className="dice-hint" id="dice-hint">Нажми на кубик, чтобы повернуть его. На клавиатуре можно использовать стрелки.</p>
      <div className="move-dice" role="group" aria-label="Выпавшие стороны">
        {dice.map((side, index) => {
          const Face = faces[side - 1]
          return (
            <button type="button" className="move-die" key={index} data-dialog-focus={index === 0 ? true : undefined}
              aria-describedby="dice-hint" aria-label={`${index === 0 ? 'Первый' : 'Второй'} кубик: ${side}`}
              onClick={() => rotate(index, 1)}
              onKeyDown={event => {
                if (['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'].includes(event.key)) {
                  event.preventDefault()
                  rotate(index, event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1)
                }
              }}>
              <span className="die-face" key={side}>
                <Face strokeWidth={1.85} aria-hidden="true" />
                {lastRotated === index && <span className="die-burst"><ArcadeBurst count={18} /></span>}
              </span>
            </button>
          )
        })}
      </div>
      <p className="dice-total" data-double={dice[0] === dice[1]} role="status">
        Сумма: <strong key={dice[0] + dice[1]}>{dice[0] + dice[1]}</strong>{dice[0] === dice[1] && <span>Дубль</span>}
      </p>
      <div className="turn-controls">
        <button type="submit" className="session-button primary">{submitLabel}</button>
        {onPaidMove && (
          <button type="button" className="session-button secondary" onClick={() => onPaidMove(dice)}>Оплатить выход и пойти</button>
        )}
      </div>
    </form>
  )
}
