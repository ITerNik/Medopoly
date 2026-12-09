import type { Team } from '../party-data'
import { teamArt } from '../team-art'

export function TeamToken({ team, index }: { team: Team; index: number }) {
  return (
    <span className="team-token" aria-hidden="true">
      <img alt="" src={teamArt(team, index)} />
      {team.image === null && <span className="token-number">{index + 1}</span>}
    </span>
  )
}
