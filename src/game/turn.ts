import { movePath, route, randomCategory } from './board-state'
import { auctionStepFor, buyoutPrice, cityPrice, priceScale } from './economy'
import { casinoCell, casinoSymbols, deckFor, dietCell, dietFeeFor, goToDietCell, maxDietAttempts, startBonusFor, startCell } from './party-data'
import type { CardCategory, CasinoSymbol, EventCard, GameConfig, RewardCategory } from './party-data'

export interface TeamProgress { balance: number; cell: number; dietAttempts: number | null }
export interface CityOwnership { team: number; price: number }
export type DicePair = readonly [number, number]
export interface Auction { bidders: number[]; leader: number | null; amount: number; reserve: number; step: number }
export type CasinoReels = [CasinoSymbol, CasinoSymbol, CasinoSymbol]
export interface CasinoResult { stake: number; reels: CasinoReels }
export const casinoWinChance = .1

export type Landing =
  | { kind: 'purchase'; cell: number }
  | { kind: 'buyout'; cell: number }
  | { kind: 'auction'; cell: number; auction: Auction }
  | { kind: 'card'; cell: number; category: CardCategory; index: number; alternateIndex?: number }
  | { kind: 'casino'; result: CasinoResult | null }
  | { kind: 'diet-arrival' }
  | { kind: 'diet-failed' }
  | { kind: 'done' }

export interface TurnCheckpoint {
  progress: TeamProgress[]
  owners: Partial<Record<number, CityOwnership>>
  current: number
  turnNumber: number
  playedCards: Record<RewardCategory, number[]>
}

export interface Party extends TurnCheckpoint {
  config: GameConfig
  resultsShown: boolean
  landing: Landing | null
  extraTurn: boolean
  undo: TurnCheckpoint | null
}

export function newParty(config: GameConfig): Party {
  return {
    config,
    progress: config.teams.map(() => ({ balance: 0, cell: startCell, dietAttempts: null })),
    owners: {}, current: 0, turnNumber: 1, playedCards: { tasks: [], games: [] },
    resultsShown: false, landing: null, extraTurn: false, undo: null,
  }
}

function drawCardIndex(party: Party, category: CardCategory): number {
  const deck = deckFor(party.config.cardSet.decks, category)
  const played = new Set(category === 'pleasures' ? [] : party.playedCards[category])
  const available = deck.map((_, index) => index).filter(index => !played.has(index))
  return available[Math.floor(Math.random() * available.length)]
}

function cityLanding(party: Party, cell: number): Landing {
  const owner = party.owners[cell]
  if (!owner) return { kind: 'purchase', cell }
  return owner.team === party.current ? { kind: 'done' } : { kind: 'buyout', cell }
}

export function move(party: Party, dice: DicePair, payForDiet = false): Party {
  const [first, second] = dice
  if (party.landing || ![first, second].every(face => Number.isInteger(face) && face >= 1 && face <= 6)) return party
  const team = party.progress[party.current]
  const { dietAttempts } = team
  const double = first === second
  const undo = {
    progress: party.progress, owners: party.owners, current: party.current,
    turnNumber: party.turnNumber, playedCards: party.playedCards,
  }
  if (dietAttempts !== null && !payForDiet && !double && dietAttempts + 1 < maxDietAttempts) {
    const progress = [...party.progress]
    progress[party.current] = { ...team, dietAttempts: dietAttempts + 1 }
    return { ...party, progress, landing: { kind: 'diet-failed' }, extraTurn: false, undo }
  }
  const fee = dietAttempts !== null && (payForDiet || !double) ? dietFeeFor(party.config.cardSet) : 0

  const path = movePath(team.cell, first + second)
  const target = path[path.length - 1]
  const sentToDiet = target.id === goToDietCell
  const bonus = path.slice(1).some(cell => cell.id === startCell) ? startBonusFor(party.config.cardSet) : 0
  const progress = party.progress.map((team, index) =>
    index === party.current
      ? { cell: sentToDiet ? dietCell : target.id, balance: team.balance - fee + bonus, dietAttempts: sentToDiet ? 0 : null }
      : team,
  )
  let landing: Landing
  if (sentToDiet) {
    landing = { kind: 'diet-arrival' }
  } else if (target.id === casinoCell) {
    landing = { kind: 'casino', result: null }
  } else if ('kind' in target && target.kind === 'chance') {
    const category = randomCategory()
    landing = { kind: 'card', cell: target.id, category, index: drawCardIndex(party, category) }
  } else if ('kind' in target) {
    landing = cityLanding(party, target.id)
  } else {
    landing = { kind: 'done' }
  }
  return { ...party, progress, landing, extraTurn: !sentToDiet && dietAttempts === null && double, undo }
}

export function undoTurn(party: Party): Party {
  return party.undo ? { ...party, ...party.undo, landing: null, extraTurn: false, undo: null } : party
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

export function switchRewardCard(party: Party): Party {
  const { landing } = party
  if (landing?.kind !== 'card' || landing.category === 'pleasures') return party
  const category = landing.category === 'tasks' ? 'games' : 'tasks'
  return {
    ...party,
    landing: {
      ...landing,
      category,
      index: landing.alternateIndex ?? drawCardIndex(party, category),
      alternateIndex: landing.index,
    },
  }
}

export function eventEffect(party: Party, card: EventCard): { amount: number; landing: Landing; cell?: number } {
  const { cardSet } = party.config
  if (card.travel === 'diet') return { amount: 0, cell: dietCell, landing: { kind: 'diet-arrival' } }
  if (card.travel === 'start') {
    return { amount: startBonusFor(cardSet), cell: startCell, landing: { kind: 'done' } }
  }
  if (card.travel === 'rival-city' || card.travel === 'free-city') {
    const position = party.progress[party.current].cell
    const ahead = movePath(position, route.length - 1).slice(1)
    const index = ahead.findIndex(cell => {
      if (!('kind' in cell) || cell.kind !== 'city') return false
      const owner = party.owners[cell.id]
      return card.travel === 'free-city' ? owner === undefined : owner !== undefined && owner.team !== party.current
    })
    if (index >= 0) {
      const { id } = ahead[index]
      const passedStart = ahead.slice(0, index).some(cell => cell.id === startCell)
      return { cell: id, amount: passedStart ? startBonusFor(cardSet) : 0, landing: cityLanding(party, id) }
    }
  }
  return { amount: card.amount, landing: { kind: 'done' } }
}

export function completeCard(party: Party, outcome: CardOutcome): Party {
  if (party.landing?.kind !== 'card') return party
  const { category, index } = party.landing
  const deck = deckFor(party.config.cardSet.decks, category)
  const card = deck[index]
  if ((category === 'pleasures') !== (outcome.kind === 'event')) return party

  const effect = outcome.kind === 'event' ? eventEffect(party, card) : null
  const amount = effect?.amount ?? (outcome.kind === 'failed' ? 0 : outcome.kind === 'partial' ? outcome.amount : card.amount)
  if (outcome.kind === 'partial' && (!Number.isSafeInteger(amount) || amount < 0 || amount > card.amount)) return party
  let playedCards = party.playedCards
  if (category !== 'pleasures') {
    const played = [...playedCards[category], index]
    playedCards = { ...playedCards, [category]: played.length >= deck.length ? [] : played }
  }

  const sentToDiet = effect?.landing.kind === 'diet-arrival'
  return {
    ...party,
    playedCards,
    progress: party.progress.map((team, position) =>
      position === party.current ? {
        cell: effect?.cell ?? team.cell,
        balance: team.balance + amount,
        dietAttempts: sentToDiet ? 0 : team.dietAttempts,
      } : team,
    ),
    extraTurn: !sentToDiet && party.extraTurn,
    landing: effect?.landing ?? { kind: 'done' },
  }
}

export function endTurn(party: Party): Party {
  const kind = party.landing?.kind
  return kind === 'done' || kind === 'diet-arrival' || kind === 'diet-failed'
    ? {
        ...party,
        current: party.extraTurn ? party.current : (party.current + 1) % party.progress.length,
        turnNumber: Math.min(party.turnNumber + 1, Number.MAX_SAFE_INTEGER),
        landing: null,
        extraTurn: false,
      }
    : party
}
