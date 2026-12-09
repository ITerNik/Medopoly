import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { cellLabel } from '../board-state'
import { chanceLabels, tiles } from '../board-data'
import { cityPrice, priceScale } from '../economy'
import { deckFor } from '../party-data'
import type { Card, CardCategory } from '../party-data'
import { auctionMinimum, buyoutOffer } from '../turn'
import type { Auction, CardOutcome, Party } from '../turn'
import { CasinoControls } from './CasinoControls'

interface TurnPanelProps {
  party: Party
  onMove: (steps: number) => void
  onBuy: () => void
  onBuyout: () => void
  onDeclineBuyout: () => void
  onDecline: () => void
  onBid: (bid: number | null) => void
  onCompleteCard: (outcome: CardOutcome) => void
  onCasinoSpin: (stake: number) => void
  onCasinoFinish: () => void
  onEndTurn: () => void
}

function BidControls({ party, auction, onBid }: { party: Party; auction: Auction; onBid: TurnPanelProps['onBid'] }) {
  const bidder = auction.bidders[0]
  const minimum = auctionMinimum(auction)
  const [bid, setBid] = useState(String(minimum))
  const { teams } = party.config
  return (
    <form className="turn-controls" onSubmit={event => {
      event.preventDefault()
      onBid(Number(bid))
    }}>
      <p>{auction.leader === null ? `Начальная цена: ${auction.reserve} кислинок.`
        : `Лидирует «${teams[auction.leader].name}»: ${auction.amount} кислинок.`}</p>
      <label>Ставка команды «{teams[bidder].name}»
        <input data-dialog-focus type="number" min={minimum} max={party.progress[bidder].balance} step={auction.step}
          inputMode="numeric" required value={bid} onChange={event => setBid(event.target.value)} />
      </label>
      <button type="submit" className="session-button primary">Сделать ставку</button>
      <button type="button" className="session-button secondary" onClick={() => onBid(null)}>Пас</button>
      <p className="auction-step">Шаг: {auction.step} кислинок</p>
    </form>
  )
}

function CardControls({ card, category, onComplete }: {
  card: Card
  category: CardCategory
  onComplete: (outcome: CardOutcome) => void
}) {
  const [partial, setPartial] = useState(false)
  const [amount, setAmount] = useState('')
  const partialInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (partial) partialInput.current?.focus()
  }, [partial])

  return (
    <div className="turn-card">
      <p>{card.text}</p>
      <p><strong>{new Intl.NumberFormat('ru', { signDisplay: 'exceptZero' }).format(card.amount)} кислинок</strong></p>
      {category === 'pleasures' ? (
        <button data-dialog-focus type="button" className="session-button primary" onClick={() => onComplete({ kind: 'event' })}>
          Применить событие
        </button>
      ) : (
        <>
          <div className="turn-controls">
            <button data-dialog-focus type="button" className="session-button primary" onClick={() => onComplete({ kind: 'full' })}>Выполнено</button>
            <button type="button" className="session-button secondary" aria-expanded={partial}
              onClick={() => setPartial(value => !value)}>Частично</button>
            <button type="button" className="session-button secondary" onClick={() => onComplete({ kind: 'failed' })}>Не выполнено</button>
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

export function TurnPanel({ party, onMove, onBuy, onBuyout, onDeclineBuyout, onDecline, onBid,
  onCompleteCard, onCasinoSpin, onCasinoFinish, onEndTurn }: TurnPanelProps) {
  const [steps, setSteps] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const { current, landing } = party
  const phase = landing?.kind ?? 'move'
  const bidder = landing?.kind === 'auction' ? landing.auction.bidders[0] : null
  const casinoPlayed = landing?.kind === 'casino' && landing.result !== null
  const position = party.progress[current]
  const city = landing?.kind === 'purchase' ? tiles.find(tile => tile.id === landing.cell && tile.kind === 'city') : null
  const price = city?.kind === 'city' ? cityPrice(city, priceScale(party.config.cardSet)) : null
  const offer = buyoutOffer(party)
  const card = landing?.kind === 'card' ? deckFor(party.config.cardSet.decks, landing.category)[landing.index] : null
  const title = landing?.kind === 'card' ? chanceLabels[landing.category]
    : landing?.kind === 'auction' ? 'Аукцион'
    : landing?.kind === 'purchase' || landing?.kind === 'buyout' ? cellLabel(landing.cell)
    : landing?.kind === 'casino' ? 'Казино «Лудка»'
    : `Ход команды «${party.config.teams[current].name}»`

  function showDialog() {
    const element = dialog.current
    if (!element) return
    if (!element.open) element.showModal()
    element.querySelector<HTMLElement>('[data-dialog-focus]:not(:disabled)')?.focus()
  }

  useEffect(() => {
    if (phase === 'done') dialog.current?.close()
    else showDialog()
  }, [phase, bidder, casinoPlayed, current])

  return (
    <section className="turn-dock" aria-label="Текущий ход">
      <button ref={opener} type="button" className="session-button primary" onClick={phase === 'done' ? onEndTurn : showDialog}>
        {phase === 'done' ? 'Завершить ход' : phase === 'move' ? 'Сделать ход' : 'Открыть действие'}
      </button>
      <dialog ref={dialog} className="turn-panel" aria-labelledby="turn-title" onClose={() => {
        if (!dialog.current?.open) opener.current?.focus()
      }}>
        <header className="turn-heading">
          <h2 id="turn-title">{title}</h2>
          <button type="button" className="session-button secondary turn-dismiss" aria-label="Свернуть окно"
            onClick={() => dialog.current?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        {phase === 'move' && (
          <form className="turn-controls" onSubmit={event => {
            event.preventDefault()
            onMove(Number(steps))
            setSteps('')
          }}>
            <label>Число шагов (2–12)
              <input data-dialog-focus type="number" min={2} max={12} step="1" inputMode="numeric"
                required value={steps} onChange={event => setSteps(event.target.value)} />
            </label>
            <button type="submit" className="session-button primary">Передвинуть фишку</button>
          </form>
        )}
        {landing?.kind === 'purchase' && price !== null && (
          <div className="turn-controls">
            <p>{price} кислинок{position.balance < price ? ' · Недостаточно средств' : ''}</p>
            <button data-dialog-focus type="button" className="session-button primary" onClick={onBuy} disabled={position.balance < price}>Купить</button>
            <button data-dialog-focus type="button" className="session-button secondary" onClick={onDecline}>Отказаться и начать аукцион</button>
          </div>
        )}
        {offer && (
          <div className="turn-card">
            <p>Владелец: «{party.config.teams[offer.seller].name}»</p>
            <p>{offer.price === null ? 'Выкуп недоступен.'
              : `Выкуп: ${offer.price.toLocaleString('ru')} кислинок${position.balance < offer.price ? ' · Недостаточно средств' : ''}`}</p>
            <div className="turn-controls">
              <button data-dialog-focus type="button" className="session-button primary" onClick={onBuyout} disabled={!offer.affordable}>
                Выкупить
              </button>
              <button data-dialog-focus type="button" className="session-button secondary" onClick={onDeclineBuyout}>Пропустить</button>
            </div>
          </div>
        )}
        {landing?.kind === 'auction' && (
          <BidControls key={`${bidder}:${landing.auction.amount}`} party={party} auction={landing.auction} onBid={onBid} />
        )}
        {landing?.kind === 'card' && card && (
          <CardControls key={`${landing.cell}:${landing.category}:${landing.index}`} card={card} category={landing.category} onComplete={onCompleteCard} />
        )}
        {landing?.kind === 'casino' && (
          <CasinoControls balance={position.balance} result={landing.result} onSpin={onCasinoSpin} onFinish={onCasinoFinish} />
        )}
      </dialog>
    </section>
  )
}
