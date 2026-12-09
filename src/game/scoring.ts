import { tiles } from './board-data'
import type { CityTile } from './board-data'
import { cityPrice, priceScale } from './economy'
import type { Party } from './turn'

export const monopolyMultiplier = 1.5
export const balanceMultiplier = 0.5

const groups = new Map<CityTile['stripe'], CityTile[]>()
for (const tile of tiles) {
  if (tile.kind !== 'city') continue
  const group = groups.get(tile.stripe)
  if (group) group.push(tile)
  else groups.set(tile.stripe, [tile])
}

export function teamScores(party: Party) {
  const scores = party.config.teams.map((team, index) => {
    const { balance } = party.progress[index]
    return { team, index, balance, cities: 0, monopolies: 0, points: balance * balanceMultiplier }
  })
  const scale = priceScale(party.config.cardSet)

  for (const cities of groups.values()) {
    const firstOwner = party.owners[cities[0].id]?.team
    const monopoly = firstOwner !== undefined && cities.length > 1
      && cities.every(city => party.owners[city.id]?.team === firstOwner)
    if (monopoly) scores[firstOwner].monopolies++

    for (const city of cities) {
      const owner = party.owners[city.id]?.team
      if (owner === undefined) continue
      scores[owner].cities++
      scores[owner].points += cityPrice(city, scale) * (monopoly ? monopolyMultiplier : 1)
    }
  }

  return scores.sort((left, right) => right.points - left.points)
}
