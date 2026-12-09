import type { CSSProperties } from 'react'
import { tiles } from '../board-data'
import { buyoutPrice, cityPrice, priceScale } from '../economy'
import type { Party } from '../turn'
import { Corners } from './Corners'
import { MovingToken } from './MovingToken'
import type { TokenMotion } from './MovingToken'
import { TeamToken } from './TeamToken'
import { Chance, City } from './Tiles'
import '../../styles/board.css'

export function Board({ party, motion, onMotionEnd }: { party: Party; motion: TokenMotion | null; onMotionEnd: () => void }) {
  const { teams, cardSet } = party.config
  const { progress, landing } = party
  const scale = priceScale(cardSet)

  function tokens(cell: number) {
    const here = teams.flatMap((team, index) =>
      index !== motion?.teamIndex && progress[index].cell === cell ? [{ team, index }] : [])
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
            <div key={tile.id} className={`tile-slot ${tile.edge}`} style={style} data-cell-id={tile.id}>
              {tile.kind === 'city'
                ? <City tile={tile} price={owner ? buyoutPrice(owner.price) : cityPrice(tile, scale)}
                    owner={owner ? teams[owner.team] : undefined} ownerIndex={owner?.team} />
                : <Chance tile={tile} activeFace={!motion && landing?.kind === 'card' && landing.cell === tile.id ? landing.category : 'secret'} />}
              {tokens(tile.id)}
            </div>
          )
        })}
        <Corners tokens={tokens} />
        {motion && <MovingToken motion={motion} team={teams[motion.teamIndex]} onFinish={onMotionEnd} />}
      </div>
    </main>
  )
}
