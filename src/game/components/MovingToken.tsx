import { useLayoutEffect, useRef } from 'react'
import { playGameSound } from '../game-sound'
import type { Team } from '../party-data'
import { ArcadeBurst } from './ArcadeBurst'
import { TeamToken } from './TeamToken'

export interface TokenMotion {
  teamIndex: number
  from: number
  to: number
}

const arrivalTime = 500
const impactDuration = 365
const rest = 'translate(-50%, -50%)'
const squat = 'translate(-50%, -39%) scale(1.26, .68)'
const takeoff = 'translate(-50%, calc(-50% - 4cqw)) rotate(-19deg) scale(1.12, 1.43)'
const apex = 'translate(-50%, calc(-50% - 7cqw)) rotate(12deg) scale(1.37)'
const squash = 'translate(-50%, -42%) rotate(9deg) scale(1.34, .71)'

export function MovingToken({ motion, team, onFinish }: {
  motion: TokenMotion
  team: Team
  onFinish: () => void
}) {
  const token = useRef<HTMLSpanElement>(null)
  const impact = useRef<HTMLSpanElement>(null)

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
    const start = center(motion.from)
    const end = center(motion.to)
    if (!start || !end || bounds.width === 0 || bounds.height === 0) {
      onFinish()
      return
    }

    const duration = arrivalTime + impactDuration
    const frameAt = (time: number, progress: number, transform: string, easing = 'linear'): Keyframe => ({
      left: `${start.x + (end.x - start.x) * progress}%`,
      top: `${start.y + (end.y - start.y) * progress}%`,
      transform,
      easing,
      offset: time / duration,
    })
    const frames = [
      frameAt(0, 0, rest, 'ease-in'),
      frameAt(65, 0, squat, 'ease-out'),
      frameAt(165, .22, takeoff),
      frameAt(280, .56, apex, 'ease-in'),
      frameAt(arrivalTime, 1, squash, 'ease-out'),
      frameAt(arrivalTime + 90, 1, 'translate(-50%, -50%) scale(1.16)', 'ease-out'),
      frameAt(duration, 1, rest),
    ]
    if (impact.current) {
      impact.current.style.left = `${end.x}%`
      impact.current.style.top = `${end.y}%`
      impact.current.style.setProperty('--burst-delay', `${arrivalTime}ms`)
    }
    const animation = element.animate(frames, { duration, fill: 'both' })
    const landingSound = window.setTimeout(() => playGameSound('landing'), arrivalTime)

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
      window.clearTimeout(landingSound)
    }
  }, [motion, onFinish])

  return (
    <>
      <span ref={impact} className="token-impact"><ArcadeBurst /></span>
      <span ref={token} className="moving-token" aria-hidden="true">
        <TeamToken team={team} index={motion.teamIndex} />
      </span>
    </>
  )
}
