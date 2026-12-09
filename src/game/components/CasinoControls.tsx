import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Candy, Cherry, Gem, Star } from 'lucide-react'
import { playGameSound } from '../game-sound'
import { casinoSymbols } from '../party-data'
import { casinoDelta, casinoStakeLimit, casinoWinChance } from '../turn'
import type { CasinoReels, CasinoResult } from '../turn'
import { ArcadeBurst } from './ArcadeBurst'
import { CelebrationControls, useCelebration } from './CelebrationControls'
import { WinnerConfetti } from './WinnerConfetti'

const icons = { cherry: Cherry, candy: Candy, gem: Gem, star: Star }
const restingReels: CasinoReels = ['cherry', 'candy', 'gem']
const amountFormat = new Intl.NumberFormat('ru', { signDisplay: 'exceptZero' })
const reelTimings = [740, 1060, 1380] as const
const reducedMotion = '(prefers-reduced-motion: reduce)'

function SlotReels({ reels, spinning = false, onStopped }: {
  reels: CasinoReels
  spinning?: boolean
  onStopped?: () => void
}) {
  return (
    <div className="slot-reels" aria-hidden="true">
      {reels.map((symbol, index) => {
        const track = spinning
          ? [...Array.from({ length: 12 + index * 6 }, (_, frame) => casinoSymbols[(frame + index) % casinoSymbols.length]), symbol]
          : [symbol]

        return (
          <div className="slot-reel" key={index}
            style={spinning ? { '--reel-time': `${reelTimings[index]}ms` } as CSSProperties : undefined}>
            <div className={`slot-track${spinning ? ' slot-track-spinning' : ''}`}
              onAnimationEnd={event => {
                if (!spinning || event.animationName !== 'slot-spin') return
                playGameSound('reel')
                if (index === reels.length - 1) onStopped?.()
              }}>
              {track.map((item, frame) => {
                const Icon = icons[item]
                return <span className={`slot-frame slot-${item}`} key={frame}><Icon /></span>
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

interface CasinoControlsProps {
  balance: number
  result: CasinoResult | null
  visible: boolean
  onSpin: (stake: number) => void
  onFinish: () => void
}

export function CasinoControls({ balance, result, visible, onSpin, onFinish }: CasinoControlsProps) {
  const [stake, setStake] = useState('')
  const [spinning, setSpinning] = useState(false)
  const continueButton = useRef<HTMLButtonElement>(null)
  const spinStarted = useRef(false)
  const limit = casinoStakeLimit(balance)
  const delta = result ? casinoDelta(result) : 0
  const celebrating = visible && !spinning && delta > 0
  const celebration = useCelebration(celebrating)

  useEffect(() => {
    if (!result) return
    if (!spinning) {
      const button = continueButton.current
      if (button?.closest('dialog')?.open) {
        if (spinStarted.current) playGameSound(casinoDelta(result) > 0 ? 'win' : 'miss')
        button.focus()
      }
      spinStarted.current = false
      return
    }

    const motion = window.matchMedia(reducedMotion)
    if (motion.matches) {
      setSpinning(false)
      return
    }
    const stopForReducedMotion = () => { if (motion.matches) setSpinning(false) }
    motion.addEventListener('change', stopForReducedMotion)
    // Closing the dialog can cancel animationend before the last reel stops.
    const fallback = window.setTimeout(() => setSpinning(false), reelTimings[2] + 150)
    return () => {
      motion.removeEventListener('change', stopForReducedMotion)
      window.clearTimeout(fallback)
    }
  }, [result, spinning])

  if (result) {
    return (
      <div className="casino-stage casino-result" data-outcome={spinning ? 'spinning' : delta > 0 ? 'win' : 'loss'}>
        {celebrating && celebration.confetti && (
          <>
            <WinnerConfetti />
            <span className="casino-burst"><ArcadeBurst /></span>
          </>
        )}
        <SlotReels reels={result.reels} spinning={spinning} onStopped={() => setSpinning(false)} />
        <p className="slot-result" role="status">
          {spinning ? 'Крутятся барабаны…' : (
            <>
              <span>{delta > 0 ? 'Выигрыш' : 'Проигрыш'}</span>
              <strong>{amountFormat.format(delta)}</strong>
              <span>кислинок</span>
            </>
          )}
        </p>
        <button ref={continueButton} data-dialog-focus type="button" className="session-button primary"
          disabled={spinning} onClick={onFinish}>Продолжить</button>
        {celebrating && <CelebrationControls {...celebration} />}
      </div>
    )
  }

  if (limit === 0) {
    return (
      <div className="casino-stage">
        <SlotReels reels={restingReels} />
        <p>Недостаточно кислинок для ставки.</p>
        <button data-dialog-focus type="button" className="session-button secondary" onClick={onFinish}>Пропустить</button>
      </div>
    )
  }

  return (
    <div className="casino-stage">
      <SlotReels reels={restingReels} />
      <p className="casino-rules">Три одинаковых символа <strong>Шанс {casinoWinChance * 100}%</strong></p>
      <form className="turn-controls casino-form" onSubmit={event => {
        event.preventDefault()
        const amount = Number(stake)
        if (!Number.isSafeInteger(amount) || amount < 1 || amount > limit) return
        spinStarted.current = true
        setSpinning(!window.matchMedia(reducedMotion).matches)
        onSpin(amount)
      }}>
        <label>Ставка, кислинки
          <input data-dialog-focus type="number" min={1} max={limit} step="1" inputMode="numeric"
            required value={stake} onChange={event => setStake(event.target.value)} />
        </label>
        <div className="casino-actions">
          <button type="submit" className="session-button primary">Крутить слоты</button>
          <button type="button" className="session-button secondary" onClick={onFinish}>Пропустить</button>
        </div>
      </form>
    </div>
  )
}
