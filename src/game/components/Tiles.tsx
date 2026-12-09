import { CircleQuestionMark, ClipboardCheck, Dices, OctagonAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { chanceCategories, chanceLabels } from '../board-data'
import type { ChanceFace, ChanceTile, CityTile, Owner } from '../board-data'

const assets = `${import.meta.env.BASE_URL}assets/`

interface CityProps {
  tile: CityTile
  owner: Owner
  onActivate: () => void
}

export function City({ tile, owner, onActivate }: CityProps) {
  return (
    <button
      type="button"
      className={`tile city ${owner.className}`}
      data-node-id={`444:${tile.id}`}
      aria-label={`${tile.label.replace('\n', ' ')}. ${tile.price}. ${owner.label}`}
      onClick={onActivate}
    >
      <span className={`city-fill stripe-${tile.stripe}`} aria-hidden="true" />
      <span className="city-name">{tile.label}</span>
      <span className="team-mark" aria-hidden="true">
        <img src={assets + 'favicon.svg'} alt="" className="pink-mark" />
        <img src={assets + 'swirl-orange.svg'} alt="" className="orange-mark" />
      </span>
      <span className="price">{tile.price}<img src={assets + 'swirl-white.svg'} alt="" /></span>
    </button>
  )
}

const chanceIcons: Record<ChanceFace, LucideIcon> = {
  secret: CircleQuestionMark,
  pleasures: OctagonAlert,
  games: Dices,
  tasks: ClipboardCheck,
}

interface ChanceProps {
  tile: ChanceTile
  activeFace: ChanceFace
  onActivate: () => void
}

const chanceFaces = ['secret', ...chanceCategories] as const

export function Chance({ tile, activeFace, onActivate }: ChanceProps) {
  return (
    <button
      type="button"
      className="tile chance"
      data-node-id={`444:${tile.id}`}
      aria-label={chanceLabels[activeFace]}
      onClick={onActivate}
    >
      {chanceFaces.map(face => {
        const Icon = chanceIcons[face]
        return (
          <span key={face} className={`chance-face ${face} ${face === activeFace ? 'shown' : ''}`} aria-hidden="true">
            <Icon strokeWidth={2.5} />
            <span>{chanceLabels[face]}</span>
          </span>
        )
      })}
    </button>
  )
}
