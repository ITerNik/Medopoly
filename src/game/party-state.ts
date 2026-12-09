import { chanceCategories, tiles } from './board-data'
import { gameLocation, route } from './board-state'
import { cityPrice, priceScale } from './economy'
import { casinoCell, casinoSymbols, deckFor, dietCell, isTaskTitle, maxDietAttempts, maxTeams, maxReward, maxStartBonus, newTeam, startCell } from './party-data'
import type { Card, CardSet, Decks, Team } from './party-data'
import { auctionMinimum, newParty, startAuction } from './turn'
import type { CasinoReels, Landing, Party, TurnCheckpoint } from './turn'

export interface SavedGame { sets: CardSet[]; party: Party | null }

const storageKey = `medopoliya:party:v2:${gameLocation}`
const legacyKey = `medopoliya:party:v1:${gameLocation}`
const cellIds = new Set(route.map(cell => cell.id))

export function saveGame(game: SavedGame): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(game))
    return true
  } catch {
    return false
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function isTeam(value: unknown): value is Team {
  return isRecord(value) && typeof value.name === 'string' && value.name.trim().length > 0
    && (value.image === null || (typeof value.image === 'string'
      && /^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value.image)))
}

function isCard(value: unknown): value is Card {
  return isRecord(value) && typeof value.text === 'string' && value.text.trim().length > 0
    && (value.title === undefined || isTaskTitle(value.title))
    && typeof value.amount === 'number' && Number.isInteger(value.amount)
    && value.amount >= 0 && value.amount <= maxReward
}

function isDeck(value: unknown): value is Card[] {
  return Array.isArray(value) && value.length > 0 && value.every(isCard)
}

function isDecks(value: unknown): value is Decks {
  return isRecord(value) && isDeck(value.tasks) && isDeck(value.games)
}

function isCardSet(value: unknown): value is CardSet {
  return isRecord(value) && typeof value.id === 'string'
    && typeof value.name === 'string' && value.name.trim().length > 0 && isDecks(value.decks)
    && isOptionalAmount(value.auctionStep, maxReward)
    && isOptionalAmount(value.startBonus, maxStartBonus)
}

function isOptionalAmount(value: unknown, limit: number): boolean {
  return value === undefined || (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= limit)
}

function isTeams(value: unknown): value is Team[] {
  return Array.isArray(value) && value.length > 0 && value.length <= maxTeams && value.every(isTeam)
}

function legacyTeamNames(teams: Team[]): Team[] {
  return teams.map((team, index) => team.name === `Игрок ${index + 1}`
    ? { ...team, name: newTeam(index).name }
    : team)
}

function isIndex(value: unknown, length: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < length
}

function isCasinoReels(value: unknown): value is CasinoReels {
  return Array.isArray(value) && value.length === 3 && value.every(symbol => casinoSymbols.some(item => item === symbol))
}

function parseLanding(value: unknown, party: Party): Landing | null {
  if (!isRecord(value)) return null
  if (value.kind === 'done') return { kind: 'done' }
  const { dietAttempts } = party.progress[party.current]
  if (value.kind === 'diet-arrival' && dietAttempts === 0) return { kind: 'diet-arrival' }
  if (value.kind === 'diet-failed' && dietAttempts !== null && dietAttempts > 0) return { kind: 'diet-failed' }
  if (value.kind === 'casino' && party.progress[party.current].cell === casinoCell) {
    if (value.result === null) return { kind: 'casino', result: null }
    if (isRecord(value.result)) {
      const { stake, reels, roll } = value.result
      if (typeof stake === 'number' && Number.isSafeInteger(stake) && stake > 0) {
        if (isCasinoReels(reels)) return { kind: 'casino', result: { stake, reels } }
        if (typeof roll === 'number' && Number.isInteger(roll) && roll >= 1 && roll <= 6) {
          const legacyReels: CasinoReels = roll >= 4 ? ['star', 'star', 'star'] : ['cherry', 'candy', 'gem']
          return { kind: 'casino', result: { stake, reels: legacyReels } }
        }
      }
    }
    return { kind: 'done' }
  }

  const cell = tiles.find(tile => tile.id === value.cell && tile.id === party.progress[party.current].cell)
  if (!cell) return null

  if (value.kind === 'card' && cell.kind === 'chance') {
    const category = chanceCategories.find(item => item === value.category)
    if (category && isIndex(value.index, deckFor(party.config.cardSet.decks, category).length)) {
      const { decks } = party.config.cardSet
      const other = category === 'tasks' ? 'games' : 'tasks'
      const alternateIndex = category !== 'pleasures' && isIndex(value.alternateIndex, decks[other].length)
        ? value.alternateIndex : undefined
      return { kind: 'card', cell: cell.id, category, index: value.index, alternateIndex }
    }
  }

  if (cell.kind !== 'city') return null
  const owner = party.owners[cell.id]
  if (value.kind === 'buyout') {
    return owner && owner.team !== party.current ? { kind: 'buyout', cell: cell.id } : null
  }
  if (owner !== undefined) return null
  if (value.kind === 'purchase') return { kind: 'purchase', cell: cell.id }
  if (value.kind === 'auction' && isRecord(value.auction)) {
    const { leader, amount, bidders, reserve, step } = value.auction
    if (typeof reserve !== 'number' || !Number.isSafeInteger(reserve) || reserve < 1
      || typeof step !== 'number' || !Number.isSafeInteger(step) || step < 1) {
      return startAuction({ ...party, landing: { kind: 'purchase', cell: cell.id } }).landing
    }

    if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 0) return null
    if (leader === null ? amount !== 0 : (!isIndex(leader, party.progress.length) || leader === party.current
      || amount < reserve || (amount - reserve) % step !== 0 || party.progress[leader].balance < amount)) return null
    if (!Array.isArray(bidders)) return null
    const auction = { leader: leader as number | null, amount, reserve, step, bidders: [] as number[] }
    const queue = [...new Set(bidders.filter((index): index is number =>
      isIndex(index, party.progress.length) && index !== party.current && index !== leader
      && party.progress[index].balance >= auctionMinimum(auction),
    ))]
    if (queue.length) return { kind: 'auction', cell: cell.id, auction: { ...auction, bidders: queue } }
  }
  return null
}

function playedIndexes(value: unknown, length: number): number[] {
  if (!Array.isArray(value)) return []
  const indexes = [...new Set(value.filter((index): index is number => isIndex(index, length)))]
  return indexes.length < length ? indexes : []
}

function parseCheckpoint(value: Record<string, unknown>, teamCount: number, decks: Decks, scale: number, legacy = false): TurnCheckpoint {
  const progress = Array.isArray(value.progress) ? value.progress : []
  const played = isRecord(value.playedCards) ? value.playedCards : {}
  const checkpoint: TurnCheckpoint = {
    current: isIndex(value.current, teamCount) ? value.current : 0,
    turnNumber: typeof value.turnNumber === 'number' && Number.isSafeInteger(value.turnNumber) && value.turnNumber > 0
      ? value.turnNumber : 1,
    owners: {},
    playedCards: {
      tasks: playedIndexes(played.tasks, decks.tasks.length),
      games: playedIndexes(played.games, decks.games.length),
    },
    progress: Array.from({ length: teamCount }, (_, index) => {
      const entry: unknown = progress[index]
      let dietAttempts: number | null = null
      if (isRecord(entry) && entry.cell === dietCell) {
        if (isIndex(entry.dietAttempts, maxDietAttempts)) dietAttempts = entry.dietAttempts
        else if (entry.onDiet === true) dietAttempts = 0
      }
      return {
        balance: isRecord(entry) && typeof entry.balance === 'number' && Number.isSafeInteger(entry.balance) ? entry.balance : 0,
        cell: isRecord(entry) && typeof entry.cell === 'number' && cellIds.has(entry.cell) ? entry.cell : startCell,
        dietAttempts,
      }
    }),
  }
  const owners = legacy ? value.cells : value.owners
  if (isRecord(owners)) {
    for (const tile of tiles) {
      if (tile.kind !== 'city') continue
      const value = owners[tile.id]
      if (isRecord(value) && isIndex(value.team, teamCount) && typeof value.price === 'number'
        && Number.isSafeInteger(value.price) && value.price > 0) {
        checkpoint.owners[tile.id] = { team: value.team, price: value.price }
      } else {
        const owner = legacy && typeof value === 'number' ? value - 1 : value
        if (isIndex(owner, teamCount)) checkpoint.owners[tile.id] = { team: owner, price: cityPrice(tile, scale) }
      }
    }
  }
  return checkpoint
}

function parseParty(value: unknown, cardSet: CardSet, teams: Team[], legacy = false): Party | null {
  if (!isRecord(value)) return null
  const scale = priceScale(cardSet)
  const party = { ...newParty({ cardSet, teams }), ...parseCheckpoint(value, teams.length, cardSet.decks, scale, legacy) }
  party.resultsShown = value.resultsShown === true
  party.landing = parseLanding(value.landing, party)
  const undo = value.undo
  if (isRecord(undo) && isIndex(undo.current, teams.length) && isRecord(undo.owners)
    && Array.isArray(undo.progress) && undo.progress.length === teams.length) {
    party.undo = parseCheckpoint(undo, teams.length, cardSet.decks, scale)
  }
  const startedOnDiet = (party.undo?.progress[party.current].dietAttempts ?? null) !== null
  party.extraTurn = value.extraTurn === true && !startedOnDiet
    && party.landing !== null && party.progress[party.current].dietAttempts === null
  return party
}

export function readGame(): SavedGame {
  const empty: SavedGame = { sets: [], party: null }
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw !== null) {
      const saved: unknown = JSON.parse(raw)
      if (!isRecord(saved)) return empty
      const sets = Array.isArray(saved.sets) ? saved.sets.filter(isCardSet) : []
      const config = isRecord(saved.party) ? saved.party.config : null
      const teams = isRecord(config) ? config.teams ?? config.players : null
      const party = isRecord(config) && isCardSet(config.cardSet) && isTeams(teams)
        ? parseParty(saved.party, config.cardSet, config.teams ? teams : legacyTeamNames(teams))
        : null
      return { sets, party }
    }
    const previous: unknown = JSON.parse(localStorage.getItem(legacyKey) ?? 'null')
    if (!isRecord(previous) || !isRecord(previous.config) || !isDecks(previous.config.decks)) return empty
    const set: CardSet = { id: 'previous', name: 'Карточки из прошлой партии', decks: previous.config.decks }
    const teams = previous.config.teams ?? previous.config.players
    const party = isTeams(teams) ? parseParty(previous.party, set, legacyTeamNames(teams), true) : null
    return { sets: [set], party }
  } catch {
    return empty
  }
}
