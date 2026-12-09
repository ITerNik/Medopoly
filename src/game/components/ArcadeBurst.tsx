import type { CSSProperties } from 'react'

const colors = ['#ffe153', '#ff389a', '#46ffd1', '#ff743d', '#a881ff', '#64d8ff']

export function ArcadeBurst({ count = 30 }: { count?: number }) {
  return (
    <span className="arcade-burst" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <i key={index} style={{
          '--spark-angle': `${index * 360 / count}deg`,
          '--spark-reach': [.58, .82, 1.12, .95, .7][index % 5],
          '--spark-color': colors[index % colors.length],
          '--spark-delay': `${index % 4 * 13}ms`,
        } as CSSProperties} />
      ))}
    </span>
  )
}
