import { CircleQuestionMark, ClipboardCheck, Dices, OctagonAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { chanceCategories, chanceLabels } from '../board-data'
import type { ChanceFace, ChanceTile, CityTile } from '../board-data'

import type { Team } from '../party-data'
import { teamArt } from '../team-art'

const assets = `${import.meta.env.BASE_URL}assets/`

interface CityProps {
  tile: CityTile
  price: number | null
  owner?: Team
  ownerIndex?: number
}

export function City({ tile, price, owner, ownerIndex }: CityProps) {
  const priceLabel = price === null ? 'Выкуп недоступен' : `${owner ? 'Выкуп' : 'Покупка'}: ${price} кислинок`
  return (
    <button disabled
      type="button"
      className={`tile city ${owner ? 'owned' : 'free'}`}
      data-node-id={`444:${tile.id}`}
      aria-label={`${tile.label.replace('\n', ' ')}. ${priceLabel}. ${owner?.name ?? 'Свободный город'}`}
    >
      <span className={`city-fill stripe-${tile.stripe}`} aria-hidden="true" />
      <span className="city-name">{tile.label}</span>
      <span className="team-mark" aria-hidden="true">
        {owner && ownerIndex !== undefined &&
          <img key={ownerIndex} src={teamArt(owner, ownerIndex)} alt="" className={owner.image ? 'owner-image' : 'owner-swirl'} />}
        {ownerIndex !== undefined && <span className="owner-number">{ownerIndex + 1}</span>}
      </span>
      <span className="price">{price ?? '—'}<img src={assets + 'swirl-white.svg'} alt="" /></span>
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
}

const chanceFaces = ['secret', ...chanceCategories] as const

export function Chance({ tile, activeFace }: ChanceProps) {
  return (
    <button disabled
      type="button"
      className={`tile chance${activeFace === 'secret' ? '' : ' is-revealed'}`}
      data-node-id={`444:${tile.id}`}
      aria-label={chanceLabels[activeFace]}
    >
      <span className="chance-card" aria-hidden="true">
        {chanceFaces.map(face => {
          const Icon = chanceIcons[face]
          return (
            <span key={face} className={`chance-face ${face}${face === activeFace ? ' shown' : ''}`}>
              <Icon strokeWidth={2.5} />
              <span>{chanceLabels[face]}</span>
            </span>
          )
        })}
      </span>
    </button>
  )
}
