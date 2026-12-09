import type { CSSProperties } from 'react'
import { tiles } from '../board-data'
import { buyoutPrice, cityPrice, priceScale } from '../economy'
import type { Party } from '../turn'
import { Corners } from './Corners'
import { TeamToken } from './TeamToken'
import { Chance, City } from './Tiles'
import '../../styles/board.css'

export function Board({ party }: { party: Party }) {
  const { teams, cardSet } = party.config
  const { progress, landing } = party
  const scale = priceScale(cardSet)

  function tokens(cell: number) {
    const here = teams.flatMap((team, index) => progress[index].cell === cell ? [{ team, index }] : [])
    if (!here.length) return null

    return (
      <span className="board-tokens" title={here.map(({ team }) => team.name).join(', ')}>
        {here.slice(0, 3).map(({ team, index }) => <TeamToken key={index} team={team} index={index} />)}
        {here.length > 3 && <span className="team-token">+{here.length - 3}</span>}
      </span>
    )
  }

  return (
    <main className="board-viewport" aria-labelledby="board-title">
      <div className="board" data-node-id="444:34">
        <div className="board-backdrop" aria-hidden="true" />
        <h1 className="board-title" id="board-title">Мёдополия</h1>
        {tiles.map(tile => {
          const owner = party.owners[tile.id]
          const style: CSSProperties & { '--slot': number } = { '--slot': tile.slot }
          return (
            <div key={tile.id} className={`tile-slot ${tile.edge}`} style={style}>
              {tile.kind === 'city'
                ? <City tile={tile} price={owner ? buyoutPrice(owner.price) : cityPrice(tile, scale)}
                    owner={owner ? teams[owner.team] : undefined} ownerIndex={owner?.team} />
                : <Chance tile={tile} activeFace={landing?.kind === 'card' && landing.cell === tile.id ? landing.category : 'secret'} />}
              {tokens(tile.id)}
            </div>
          )
        })}
        <Corners tokens={tokens} />
      </div>
    </main>
  )
}
