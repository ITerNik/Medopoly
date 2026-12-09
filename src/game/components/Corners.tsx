import { CandyOff, Cherry, CircleArrowRight, Scale } from 'lucide-react'
import type { ReactNode } from 'react'
import { corners } from '../party-data'

const artwork = [
  { style: 'go', icon: CircleArrowRight, iconClass: 'go-arrow' },
  { style: 'diet', icon: Scale, iconClass: 'diet-icon' },
  { style: 'casino', icon: Cherry, iconClass: 'casino-icon' },
  { style: 'workout', icon: CandyOff, iconClass: 'workout-icon' },
]

export function Corners({ tokens }: { tokens: (cell: number) => ReactNode }) {
  return (
    <>
      {corners.map(({ id, label }, index) => {
        const { style, icon: Icon, iconClass } = artwork[index]
        return (
          <div key={id} className={`corner ${style}`} data-node-id={`444:${id}`} data-cell-id={id}>
            <Icon className={iconClass} strokeWidth={id === 38 ? 2.4 : 2} aria-hidden="true" />
            <span className="corner-label">{label}</span>
            {tokens(id)}
          </div>
        )
      })}
    </>
  )
}
