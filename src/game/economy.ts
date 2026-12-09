import { tiles } from './board-data'
import type { CityTile } from './board-data'
import { deckFor, startBonusFor } from './party-data'
import type { CardSet } from './party-data'

const cities = tiles.filter(tile => tile.kind === 'city')
const weights = cities.map(city => city.price).sort((a, b) => a - b)
const originalTotal = weights.reduce((total, price) => total + price, 0)
const minimumTotal = cities.length * (cities.length + 1) / 2
const highestWeights = weights.slice(-2).reduce((total, weight) => total + weight, 0)
const highestRanks = 2 * cities.length - 1
const rankByCity = new Map(cities.map((city, index) => [city.id, index]))
const buyoutMultiplier = 2

export function priceScale(set: CardSet): number {
  const { decks } = set
  const cards = [...decks.tasks, ...decks.games]
  const rewards = cards.reduce((total, card) => total + card.amount, 0)
  const largestPayout = [...cards, ...deckFor(decks, 'pleasures')]
    .reduce((largest, card) => Math.max(largest, card.amount), 0)
  const purchaseBudget = Math.floor(Math.min(originalTotal, rewards + startBonusFor(set)) / buyoutMultiplier)
  // Keep the two most expensive cities above a single payout after rounding their prices.
  const payoutScale = (Math.ceil(largestPayout * 1.2) + 2 - highestRanks) / highestWeights
  return Math.max(0, payoutScale, (purchaseBudget - minimumTotal) / originalTotal)
}

export function buyoutPrice(lastPrice: number): number | null {
  const price = lastPrice * buyoutMultiplier
  return Number.isSafeInteger(price) ? price : null
}

export function cityPrice(city: CityTile, scale: number): number {
  const rank = rankByCity.get(city.id) ?? 0
  return rank + 1 + Math.floor(weights[rank] * scale)
}

export function totalCityPrice(set: CardSet): number {
  const scale = priceScale(set)
  return cities.reduce((total, city) => total + cityPrice(city, scale), 0)
}

export function auctionStepFor(set: CardSet): number {
  return set.auctionStep ?? Math.max(1, Math.round(totalCityPrice(set) / (cities.length * 10)))
}
