import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { cellLabel } from '../board-state'
import { chanceLabels } from '../board-data'
import { deckFor, dietFeeFor, maxDietAttempts } from '../party-data'
import type { Card, CardCategory } from '../party-data'
import { eventEffect } from '../turn'
import type { CardOutcome, DicePair, Party } from '../turn'
import { CasinoControls } from './CasinoControls'
import { CityDeal } from './CityDeal'
import { MoveDice } from './MoveDice'
import { TaskShare } from './TaskShare'

interface TurnPanelProps {
  party: Party
  moving: boolean
  onMove: (dice: DicePair, payForDiet?: boolean) => void
  onBuy: () => void
  onBuyout: () => void
  onDeclineBuyout: () => void
  onDecline: () => void
  onBid: (bid: number | null) => void
  onSwitchCard: () => void
  onCompleteCard: (outcome: CardOutcome) => void
  onCasinoSpin: (stake: number) => void
  onCasinoFinish: () => void
  onEndTurn: () => void
}

const amountFormat = new Intl.NumberFormat('ru', { signDisplay: 'exceptZero' })

function CardControls({ card, category, event, onComplete, onSwitchCard }: {
  card: Card
  category: CardCategory
  event: ReturnType<typeof eventEffect> | null
  onComplete: (outcome: CardOutcome) => void
  onSwitchCard: () => void
}) {
  const [partial, setPartial] = useState(false)
  const [amount, setAmount] = useState('')
  const partialInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (partial) partialInput.current?.focus()
  }, [partial])

  return (
    <div className="turn-card">
      {category === 'pleasures' ? <p>{card.text}</p> : <TaskShare category={category} title={card.title} text={card.text} />}
      {event?.cell !== undefined && <p><strong>Куда: {cellLabel(event.cell)}</strong></p>}
      {(event?.cell === undefined || event.amount !== 0) && (
        <p><strong>{amountFormat.format(event?.amount ?? card.amount)} кислинок</strong></p>
      )}
      {category === 'pleasures' ? (
        <button data-dialog-focus type="button" className="session-button primary" onClick={() => onComplete({ kind: 'event' })}>
          Применить событие
        </button>
      ) : (
        <>
          <div className="turn-controls">
            <button type="button" className="session-button primary" onClick={() => onComplete({ kind: 'full' })}>Выполнено</button>
            <button type="button" className="session-button secondary" aria-expanded={partial}
              onClick={() => setPartial(value => !value)}>Частично</button>
            <button type="button" className="session-button secondary" onClick={() => onComplete({ kind: 'failed' })}>Не выполнено</button>
            <button data-dialog-focus type="button" className="session-button secondary" onClick={onSwitchCard}>
              {category === 'tasks' ? 'Заменить на игру' : 'Заменить на КТД'}
            </button>
          </div>
          {partial && (
            <form className="turn-controls partial-controls" onSubmit={event => {
              event.preventDefault()
              onComplete({ kind: 'partial', amount: Number(amount) })
            }}>
              <label>Награда, от 0 до {card.amount} кислинок
                <input ref={partialInput} type="number" min={0} max={card.amount} step="1" inputMode="numeric"
                  required value={amount} onChange={event => setAmount(event.target.value)} />
              </label>
              <button type="submit" className="session-button primary">Начислить</button>
            </form>
          )}
        </>
      )}
    </div>
  )
}

export function TurnPanel({ party, moving, onMove, onBuy, onBuyout, onDeclineBuyout, onDecline, onBid,
  onSwitchCard, onCompleteCard, onCasinoSpin, onCasinoFinish, onEndTurn }: TurnPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const { current, landing } = party
  const position = party.progress[current]
  const { dietAttempts } = position
  const phase = landing?.kind ?? (dietAttempts === null ? 'move' : 'diet')
  const bidder = landing?.kind === 'auction' ? landing.auction.bidders[0] : null
  const cardCategory = landing?.kind === 'card' ? landing.category : null
  const casinoPlayed = landing?.kind === 'casino' && landing.result !== null
  const dietFee = phase === 'diet' ? dietFeeFor(party.config.cardSet) : null
  const teamName = party.config.teams[current].name
  const deal = landing?.kind === 'purchase' || landing?.kind === 'buyout' || landing?.kind === 'auction' ? landing : null
  const card = landing?.kind === 'card' ? deckFor(party.config.cardSet.decks, landing.category)[landing.index] : null
  const event = card && cardCategory === 'pleasures' ? eventEffect(party, card) : null
  const title = landing?.kind === 'card' ? chanceLabels[landing.category]
    : deal?.kind === 'auction' ? `Аукцион · ${cellLabel(deal.cell)}`
    : deal ? cellLabel(deal.cell)
    : landing?.kind === 'casino' ? 'Казино «Лудка»'
    : phase === 'diet' || phase === 'diet-arrival' || phase === 'diet-failed' ? `«${teamName}» на диете`
    : `Ход команды «${teamName}»`

  function showDialog() {
    const element = dialog.current
    if (!element) return
    if (!element.open) element.showModal()
    setDialogOpen(true)
    element.querySelector<HTMLElement>('[data-dialog-focus]:not(:disabled)')?.focus()
  }

  useEffect(() => {
    if (moving) {
      dialog.current?.close()
    } else if (phase === 'done') {
      dialog.current?.close()
      opener.current?.focus({ preventScroll: true })
    } else {
      showDialog()
    }
  }, [phase, bidder, casinoPlayed, cardCategory, current, moving])

  return (
    <section className="turn-dock" aria-label="Текущий ход">
      <button ref={opener} type="button" className="session-button primary" disabled={moving} onClick={phase === 'done' ? onEndTurn : showDialog}>
        {moving ? 'Фишка движется…' : phase === 'done' ? (party.extraTurn ? 'Повторить ход' : 'Завершить ход')
          : phase === 'move' ? 'Сделать ход' : phase === 'diet' ? 'Выйти с диеты' : 'Открыть действие'}
      </button>
      <dialog ref={dialog} className="turn-panel" data-phase={phase} aria-labelledby="turn-title" onClose={() => {
        if (!dialog.current?.open) {
          setDialogOpen(false)
          opener.current?.focus()
        }
      }}>
        <header className="turn-heading">
          <h2 id="turn-title">{title}</h2>
          <button type="button" className="session-button secondary turn-dismiss" aria-label="Свернуть окно"
            onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {phase === 'move' && <MoveDice onMove={onMove} />}
        {(phase === 'diet-arrival' || phase === 'diet-failed') && (
          <div className="turn-card">
            <p>{phase === 'diet-arrival'
              ? 'В следующий ход можно оплатить выход с «Диеты» или попробовать выбросить дубль.'
              : 'Дубль не выпал. Фишка остаётся на «Диете» до следующего хода команды.'}</p>
            <button data-dialog-focus type="button" className="session-button primary" onClick={onEndTurn}>Завершить ход</button>
          </div>
        )}
        {dietFee !== null && dietAttempts !== null && (
          <div className="diet-controls">
            <p>Попытка {dietAttempts + 1} из {maxDietAttempts}. Дубль даёт бесплатный выход. После розыгрыша клетки ходит следующая команда.</p>
            <p>Цена выхода — {dietFee.toLocaleString('ru')} кислинок.</p>
            {dietAttempts + 1 === maxDietAttempts && (
              <p>Если дубль не выпадет, плата спишется автоматически и фишка пойдёт на выпавшую сумму.</p>
            )}
            {position.balance < dietFee && <p>После оплаты баланс уйдёт в минус.</p>}
            <MoveDice onMove={onMove} submitLabel="Подтвердить бросок" onPaidMove={dice => onMove(dice, true)} />
          </div>
        )}
        {deal && (
          <CityDeal key={deal.kind} party={party} deal={deal} onBuy={onBuy} onBuyout={onBuyout}
            onDecline={onDecline} onDeclineBuyout={onDeclineBuyout} onBid={onBid} />
        )}
        {landing?.kind === 'card' && card && (
          <CardControls key={`${landing.cell}:${landing.category}:${landing.index}`} card={card} category={landing.category} event={event}
            onComplete={onCompleteCard} onSwitchCard={onSwitchCard} />
        )}
        {landing?.kind === 'casino' && (
          <CasinoControls balance={position.balance} result={landing.result} visible={dialogOpen}
            onSpin={onCasinoSpin} onFinish={onCasinoFinish} />
        )}
      </dialog>
    </section>
  )
}
