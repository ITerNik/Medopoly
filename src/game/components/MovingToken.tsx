import { useLayoutEffect, useRef } from 'react'
import type { Team } from '../party-data'
import { TeamToken } from './TeamToken'

export interface TokenMotion {
  teamIndex: number
  cells: number[]
  transferTo?: number
}

const stepDuration = 110
const transferDuration = 320
const rest = 'translate(-50%, -50%)'
const hop = 'translate(-50%, calc(-50% - 7px)) scale(1.08)'
const vanish = 'translate(-50%, -50%) scale(.55)'

export function MovingToken({ motion, team, onFinish }: {
  motion: TokenMotion
  team: Team
  onFinish: () => void
}) {
  const token = useRef<HTMLSpanElement>(null)

  useLayoutEffect(() => {
    const element = token.current
    const board = element?.closest('.board')
    const viewport = board?.parentElement
    if (!element || !board || !viewport) {
      onFinish()
      return
    }

    const bounds = board.getBoundingClientRect()
    function center(cell: number) {
      const rect = board?.querySelector(`[data-cell-id="${cell}"]`)?.getBoundingClientRect()
      return rect ? {
        x: (rect.left + rect.width / 2 - bounds.left) / bounds.width * 100,
        y: (rect.top + rect.height / 2 - bounds.top) / bounds.height * 100,
      } : null
    }
    const centers = motion.cells.map(center)
    if (!centers.every(point => point !== null) || bounds.width === 0 || bounds.height === 0) {
      onFinish()
      return
    }

    const destination = motion.transferTo === undefined ? null : center(motion.transferTo)
    const walkingTime = (centers.length - 1) * stepDuration
    const duration = walkingTime + (destination ? transferDuration : 0)
    const frames: Keyframe[] = []
    centers.forEach((point, index) => {
      const next = centers[index + 1]
      frames.push({ left: `${point.x}%`, top: `${point.y}%`, transform: rest, opacity: 1, offset: index * stepDuration / duration })
      if (next) {
        frames.push({
          left: `${(point.x + next.x) / 2}%`, top: `${(point.y + next.y) / 2}%`,
          transform: hop, opacity: 1, offset: (index + .5) * stepDuration / duration,
        })
      }
    })
    if (destination) {
      const end = centers[centers.length - 1]
      frames.push(
        { left: `${end.x}%`, top: `${end.y}%`, transform: vanish, opacity: 0, offset: (walkingTime + 140) / duration },
        { left: `${destination.x}%`, top: `${destination.y}%`, transform: vanish, opacity: 0, offset: (walkingTime + 160) / duration },
        { left: `${destination.x}%`, top: `${destination.y}%`, transform: rest, opacity: 1, offset: 1 },
      )
    }
    const animation = element.animate(frames, { duration, fill: 'both' })

    let frame = 0
    function follow() {
      if (!element || !viewport || animation.playState === 'finished') return
      const rect = element.getBoundingClientRect()
      const view = viewport.getBoundingClientRect()
      viewport.scrollBy({
        left: rect.left + rect.width / 2 - view.left - viewport.clientWidth / 2,
        top: rect.top + rect.height / 2 - view.top - viewport.clientHeight / 2,
        behavior: 'instant',
      })
      frame = requestAnimationFrame(follow)
    }
    if (viewport.scrollWidth > viewport.clientWidth || viewport.scrollHeight > viewport.clientHeight) {
      frame = requestAnimationFrame(follow)
    }
    animation.onfinish = onFinish

    return () => {
      animation.onfinish = null
      animation.cancel()
      cancelAnimationFrame(frame)
    }
  }, [motion, onFinish])

  return (
    <span ref={token} className="moving-token" aria-hidden="true">
      <TeamToken team={team} index={motion.teamIndex} />
    </span>
  )
}
