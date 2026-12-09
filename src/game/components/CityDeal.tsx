import { useState } from 'react'
import { Building2, Gavel } from 'lucide-react'
import { tiles } from '../board-data'
import type { CityTile } from '../board-data'
import { cityPrice, priceScale } from '../economy'
import { auctionMinimum, buyoutOffer } from '../turn'
import type { Auction, Landing, Party } from '../turn'
import { TeamToken } from './TeamToken'

type Deal = Extract<Landing, { kind: 'purchase' | 'buyout' | 'auction' }>
const format = new Intl.NumberFormat('ru')
const coin = `${import.meta.env.BASE_URL}assets/swirl-white.svg`

function DealPrice({ city, auction, label, amount }: { city: CityTile; auction?: boolean; label: string; amount: number | null }) {
  const Icon = auction ? Gavel : Building2
  return (
    <div className="deal-price">
      <span className={`deal-color stripe-${city.stripe}`} aria-hidden="true" />
      <span className="deal-emblem"><Icon aria-hidden="true" /></span>
      <div className="deal-price-details">
        <p>{label}</p>
        {amount !== null && (
          <div className="deal-amount">
            <strong>{format.format(amount)}</strong>
            <img src={coin} alt="" />
            <span>кислинок</span>
          </div>
        )}
      </div>
    </div>
  )
}

function BidControls({ party, city, auction, onBid }: {
  party: Party
  city: CityTile
  auction: Auction
  onBid: (bid: number | null) => void
}) {
  const bidder = auction.bidders[0]
  const minimum = auctionMinimum(auction)
  const [bid, setBid] = useState(String(minimum))
  const { teams } = party.config
  return (
    <div className="deal-stage">
      <DealPrice city={city} auction
        label={auction.leader === null ? 'Начальная цена' : `Лидирует «${teams[auction.leader].name}»`}
        amount={auction.leader === null ? auction.reserve : auction.amount} />
      <form className="turn-controls deal-form" onSubmit={event => {
        event.preventDefault()
        onBid(Number(bid))
      }}>
        <label>Ставка команды «{teams[bidder].name}»
          <input data-dialog-focus type="number" min={minimum} max={party.progress[bidder].balance} step={auction.step}
            inputMode="numeric" required value={bid} onChange={event => setBid(event.target.value)} />
        </label>
        <p className="deal-muted">Шаг ставки — {format.format(auction.step)} кислинок</p>
        <div className="deal-actions">
          <button type="submit" className="session-button primary">Сделать ставку</button>
          <button type="button" className="session-button secondary" onClick={() => onBid(null)}>Пас</button>
        </div>
      </form>
    </div>
  )
}

export function CityDeal({ party, deal, onBuy, onBuyout, onDecline, onDeclineBuyout, onBid }: {
  party: Party
  deal: Deal
  onBuy: () => void
  onBuyout: () => void
  onDecline: () => void
  onDeclineBuyout: () => void
  onBid: (bid: number | null) => void
}) {
  const city = tiles.find(tile => tile.id === deal.cell)
  if (city?.kind !== 'city') return null
  if (deal.kind === 'auction') {
    const { auction } = deal
    return <BidControls key={`${auction.bidders[0]}:${auction.amount}`} party={party} city={city} auction={auction} onBid={onBid} />
  }

  const balance = party.progress[party.current].balance
  const offer = buyoutOffer(party)
  const price = deal.kind === 'purchase' ? cityPrice(city, priceScale(party.config.cardSet)) : offer?.price ?? null
  const affordable = price !== null && balance >= price
  const owner = offer && party.config.teams[offer.seller]
  return (
    <div className="deal-stage">
      <DealPrice city={city} amount={price}
        label={deal.kind === 'purchase' ? 'Покупка города' : price === null ? 'Выкуп недоступен' : 'Выкуп города'} />
      <div className="deal-facts">
        {owner && offer && (
          <span className="deal-owner"><TeamToken team={owner} index={offer.seller} />Владелец — {owner.name}</span>
        )}
        <span>Баланс команды — <strong>{format.format(balance)}</strong> кислинок</span>
        {price !== null && !affordable && <span className="deal-warning">Недостаточно кислинок</span>}
      </div>
      <div className="deal-actions">
        {deal.kind === 'purchase' ? (
          <>
            <button data-dialog-focus type="button" className="session-button primary" onClick={onBuy} disabled={!affordable}>Купить</button>
            <button data-dialog-focus type="button" className="session-button secondary" onClick={onDecline}>Отказаться и начать аукцион</button>
          </>
        ) : (
          <>
            <button data-dialog-focus type="button" className="session-button primary" onClick={onBuyout} disabled={!offer?.affordable}>Выкупить</button>
            <button data-dialog-focus type="button" className="session-button secondary" onClick={onDeclineBuyout}>Пропустить</button>
          </>
        )}
      </div>
    </div>
  )
}
