import { useEffect, useRef, useState } from 'react'
import { Music2, PartyPopper, VolumeX } from 'lucide-react'
import { isSoundEnabled, setSoundEnabled, startCelebrationMusic } from '../game-sound'

export function useCelebration(active = true) {
  const stopMusic = useRef<(() => void) | null>(null)
  const musicRequested = useRef(true)
  const [playing, setPlaying] = useState(false)
  const [confetti, setConfetti] = useState(true)

  useEffect(() => {
    if (!active) {
      setPlaying(false)
      return
    }
    if (musicRequested.current) stopMusic.current = startCelebrationMusic(() => setPlaying(true))
    return () => {
      stopMusic.current?.()
      stopMusic.current = null
    }
  }, [active])

  function toggleMusic() {
    stopMusic.current?.()
    musicRequested.current = !playing
    if (playing) {
      setPlaying(false)
    } else {
      if (!isSoundEnabled()) setSoundEnabled(true)
      stopMusic.current = startCelebrationMusic(() => setPlaying(true))
    }
  }

  return { playing, confetti, toggleMusic, toggleConfetti: () => setConfetti(value => !value) }
}

export function CelebrationControls({ playing, confetti, toggleMusic, toggleConfetti }: ReturnType<typeof useCelebration>) {
  return (
    <div className="winner-effects">
      <button type="button" className="session-button secondary" onClick={toggleMusic}>
        {playing ? <VolumeX size={17} aria-hidden="true" /> : <Music2 size={17} aria-hidden="true" />}
        {playing ? 'Выключить музыку' : isSoundEnabled() ? 'Включить музыку' : 'Включить звук'}
      </button>
      <button type="button" className="session-button secondary winner-confetti-toggle" aria-pressed={confetti}
        onClick={toggleConfetti}>
        <PartyPopper size={17} aria-hidden="true" />Конфетти
      </button>
    </div>
  )
}
