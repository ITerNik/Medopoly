import { route, randomCategory } from './board-state'
import { auctionStepFor, buyoutPrice, cityPrice, priceScale } from './economy'
import { casinoCell, casinoSymbols, deckFor, startBonusFor, startCell } from './party-data'
import type { CardCategory, CasinoSymbol, GameConfig } from './party-data'

export interface TeamProgress { balance: number; cell: number }
export interface CityOwnership { team: number; price: number }
export interface Auction { bidders: number[]; leader: number | null; amount: number; reserve: number; step: number }
export type CasinoReels = [CasinoSymbol, CasinoSymbol, CasinoSymbol]
export interface CasinoResult { stake: number; reels: CasinoReels }
export const casinoWinChance = .1

export type Landing =
  | { kind: 'purchase'; cell: number }
  | { kind: 'buyout'; cell: number }
  | { kind: 'auction'; cell: number; auction: Auction }
  | { kind: 'card'; cell: number; category: CardCategory; index: number }
  | { kind: 'casino'; result: CasinoResult | null }
  | { kind: 'done' }

export interface TurnCheckpoint {
  progress: TeamProgress[]
  owners: Partial<Record<number, CityOwnership>>
  current: number
}

export interface Party extends TurnCheckpoint {
  config: GameConfig
  landing: Landing | null
  undo: TurnCheckpoint | null
}

export function newParty(config: GameConfig): Party {
  return {
    config,
    progress: config.teams.map(() => ({ balance: 0, cell: startCell })),
    owners: {}, current: 0, landing: null, undo: null,
  }
}

export function move(party: Party, steps: number): Party {
  if (party.landing || !Number.isInteger(steps) || steps < 2 || steps > 12) return party
  const from = route.findIndex(cell => cell.id === party.progress[party.current].cell)
  const target = route[(from + steps) % route.length]
  const bonus = from + steps >= route.length ? startBonusFor(party.config.cardSet) : 0
  const progress = party.progress.map((team, index) =>
    index === party.current
      ? { cell: target.id, balance: team.balance + bonus }
      : team,
  )
  let landing: Landing
  if (target.id === casinoCell) {
    landing = { kind: 'casino', result: null }
  } else if ('kind' in target && target.kind === 'chance') {
    const category = randomCategory()
    landing = { kind: 'card', cell: target.id, category, index: Math.floor(Math.random() * deckFor(party.config.cardSet.decks, category).length) }
  } else if ('kind' in target) {
    const owner = party.owners[target.id]
    landing = owner === undefined
      ? { kind: 'purchase', cell: target.id }
      : owner.team === party.current ? { kind: 'done' } : { kind: 'buyout', cell: target.id }
  } else {
    landing = { kind: 'done' }
  }
  const undo = { progress: party.progress, owners: party.owners, current: party.current }
  return { ...party, progress, landing, undo }
}

export function undoTurn(party: Party): Party {
  return party.undo ? { ...party, ...party.undo, landing: null, undo: null } : party
}

export function casinoStakeLimit(balance: number): number {
  return Math.max(0, Math.min(balance, Number.MAX_SAFE_INTEGER - balance))
}

export function casinoDelta({ stake, reels: [first, second, third] }: CasinoResult): number {
  return first === second && second === third ? stake : -stake
}

function spinReels(): CasinoReels {
  const win = Math.random() < casinoWinChance
  const pick = () => casinoSymbols[Math.floor(Math.random() * casinoSymbols.length)]
  const first = pick()
  if (win) return [first, first, first]

  const second = pick()
  const third = pick()
  const nextSymbol = casinoSymbols[(casinoSymbols.indexOf(first) + 1) % casinoSymbols.length]
  return [first, second, first === second && second === third ? nextSymbol : third]
}

export function playCasino(party: Party, stake: number): Party {
  if (party.landing?.kind !== 'casino' || party.landing.result) return party
  const { balance } = party.progress[party.current]
  if (!Number.isSafeInteger(stake) || stake < 1 || stake > casinoStakeLimit(balance)) return party

  const result = { stake, reels: spinReels() }
  return {
    ...party,
    progress: party.progress.map((team, index) =>
      index === party.current ? { ...team, balance: team.balance + casinoDelta(result) } : team,
    ),
    landing: { kind: 'casino', result },
  }
}

export function finishCasino(party: Party): Party {
  return party.landing?.kind === 'casino' ? { ...party, landing: { kind: 'done' } } : party
}

function acquire(party: Party, cell: number, buyer: number, price: number, seller?: number): Party {
  if (party.owners[cell]?.team !== seller || party.progress[buyer].balance < price) return party
  return {
    ...party,
    owners: { ...party.owners, [cell]: { team: buyer, price } },
    progress: party.progress.map((team, index) => {
      if (index === buyer) return { ...team, balance: team.balance - price }
      if (index === seller) return { ...team, balance: team.balance + price }
      return team
    }),
    landing: { kind: 'done' },
  }
}

export function buyCity(party: Party): Party {
  if (party.landing?.kind !== 'purchase') return party
  const { cell } = party.landing
  const city = route.find(item => item.id === cell)
  return city && 'kind' in city && city.kind === 'city'
    ? acquire(party, city.id, party.current, cityPrice(city, priceScale(party.config.cardSet)))
    : party
}

export function buyoutOffer(party: Party) {
  if (party.landing?.kind !== 'buyout') return null
  const { cell } = party.landing
  const owner = party.owners[cell]
  if (!owner || owner.team === party.current) return null
  const price = buyoutPrice(owner.price)
  const affordable = price !== null && party.progress[party.current].balance >= price
    && Number.isSafeInteger(party.progress[owner.team].balance + price)
  return { cell, seller: owner.team, price, affordable }
}

export function buyOutCity(party: Party): Party {
  const offer = buyoutOffer(party)
  return offer?.affordable && offer.price !== null
    ? acquire(party, offer.cell, party.current, offer.price, offer.seller)
    : party
}

export function declineBuyout(party: Party): Party {
  return party.landing?.kind === 'buyout' ? { ...party, landing: { kind: 'done' } } : party
}

export function startAuction(party: Party): Party {
  if (party.landing?.kind !== 'purchase') return party
  const { cell } = party.landing
  const city = route.find(item => item.id === cell)
  if (!city || !('kind' in city) || city.kind !== 'city') return party

  const { cardSet } = party.config
  const reserve = cityPrice(city, priceScale(cardSet))
  const step = auctionStepFor(cardSet)
  const bidders = party.progress.map((_, index) => (party.current + index + 1) % party.progress.length)
    .filter(index => index !== party.current && party.progress[index].balance >= reserve)
  return {
    ...party,
    landing: bidders.length
      ? { kind: 'auction', cell, auction: { bidders, leader: null, amount: 0, reserve, step } }
      : { kind: 'done' },
  }
}

export function auctionMinimum(auction: Auction): number {
  return auction.leader === null ? auction.reserve : auction.amount + auction.step
}

export function auctionAction(party: Party, bid: number | null): Party {
  if (party.landing?.kind !== 'auction') return party
  const { cell, auction } = party.landing
  const [bidder, ...waiting] = auction.bidders
  const minimum = auctionMinimum(auction)
  if (bid !== null && (!Number.isSafeInteger(bid) || bid < minimum || (bid - minimum) % auction.step !== 0
    || bid > party.progress[bidder].balance)) return party
  const leader = bid === null ? auction.leader : bidder
  const amount = bid ?? auction.amount
  if (bid !== null && auction.leader !== null) waiting.push(auction.leader)
  const nextAuction = { ...auction, leader, amount }
  const bidders = waiting.filter(index => party.progress[index].balance >= auctionMinimum(nextAuction))
  if (bidders.length) return { ...party, landing: { kind: 'auction', cell, auction: { ...nextAuction, bidders } } }
  if (leader !== null) return acquire(party, cell, leader, amount)
  return { ...party, landing: { kind: 'done' } }
}

export type CardOutcome =
  | { kind: 'full' | 'failed' | 'event' }
  | { kind: 'partial'; amount: number }

export function completeCard(party: Party, outcome: CardOutcome): Party {
  if (party.landing?.kind !== 'card') return party
  const { category, index } = party.landing
  const card = deckFor(party.config.cardSet.decks, category)[index]
  if ((category === 'pleasures') !== (outcome.kind === 'event')) return party

  const amount = outcome.kind === 'failed' ? 0 : outcome.kind === 'partial' ? outcome.amount : card.amount
  if (outcome.kind === 'partial' && (!Number.isSafeInteger(amount) || amount < 0 || amount > card.amount)) return party
  return {
    ...party,
    progress: party.progress.map((team, position) =>
      position === party.current ? { ...team, balance: team.balance + amount } : team,
    ),
    landing: { kind: 'done' },
  }
}

export function endTurn(party: Party): Party {
  return party.landing?.kind === 'done'
    ? { ...party, current: (party.current + 1) % party.progress.length, landing: null }
    : party
}
