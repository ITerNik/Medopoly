import type { Team } from './party-data'

const assets = `${import.meta.env.BASE_URL}assets/`
const swirls = ['favicon.svg', 'swirl-orange.svg', 'swirl-teal.svg', 'swirl-blue.svg']

export function teamArt(team: Team, index: number): string {
  return team.image ?? assets + swirls[index % swirls.length]
}
