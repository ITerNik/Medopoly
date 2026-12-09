import type { CSSProperties } from 'react'
import { ArcadeBurst } from './ArcadeBurst'

const launches = [
  { x: '13%', y: '22%', delay: 0 },
  { x: '85%', y: '29%', delay: 370 },
  { x: '23%', y: '74%', delay: 890 },
  { x: '74%', y: '76%', delay: 1250 },
  { x: '50%', y: '13%', delay: 1690 },
]
const shades = ['#ff428e', '#ffdf62', '#63ffcb', '#be81ff', '#ff9258', '#81e9ff']

export function WinnerConfetti() {
  return (
    <div className="winner-celebration" aria-hidden="true">
      {launches.map(({ x, y, delay }) => (
        <span className="winner-firework" key={x} style={{ left: x, top: y, '--burst-delay': `${delay}ms` } as CSSProperties}>
          <ArcadeBurst count={34} />
        </span>
      ))}
      {Array.from({ length: 30 }, (_, index) => (
        <i className="winner-ribbon" key={index} style={{
          left: `${(index * 37 + 3) % 100}%`,
          '--ribbon-color': shades[index % shades.length],
          '--ribbon-delay': `${index * 114 - 2100}ms`,
          '--ribbon-duration': `${2800 + index % 8 * 260}ms`,
          '--ribbon-sway': `${index % 2 === 0 ? 1 : -1}`,
        } as CSSProperties} />
      ))}
    </div>
  )
}
