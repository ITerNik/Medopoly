import { useEffect, useRef } from 'react'
import { Trophy } from 'lucide-react'
import type { teamScores } from '../scoring'
import { ArcadeBurst } from './ArcadeBurst'
import { CelebrationControls, useCelebration } from './CelebrationControls'
import { TeamToken } from './TeamToken'
import { WinnerConfetti } from './WinnerConfetti'

export function WinnerScreen({ winners, onResume, onHome }: {
  winners: ReturnType<typeof teamScores>
  onResume: () => void
  onHome: () => void
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  const celebration = useCelebration()

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <main className="winner-screen" aria-labelledby="winner-title">
      {celebration.confetti && <WinnerConfetti />}
      <section className="winner-card">
        <Trophy className="winner-trophy" size={40} aria-hidden="true" />
        {celebration.confetti && (
          <>
            <span className="winner-burst left"><ArcadeBurst /></span>
            <span className="winner-burst right"><ArcadeBurst /></span>
          </>
        )}
        <h1 id="winner-title" ref={heading} tabIndex={-1}>{winners.length === 1 ? 'Победитель' : 'Победители'}</h1>
        <ul className="winner-teams">
          {winners.map(({ team, index }) => (
            <li key={index}>
              <TeamToken team={team} index={index} />
              <h2>{team.name}</h2>
            </li>
          ))}
        </ul>
        <dl className="winner-score">
          <dt>Итоговые очки</dt>
          <dd>{winners[0].points.toLocaleString('ru')}</dd>
        </dl>
        <div className="winner-actions">
          <button type="button" className="session-button primary" onClick={onHome}>На главную</button>
          <button type="button" className="session-button secondary" onClick={onResume}>Вернуться к игре</button>
        </div>
        <CelebrationControls {...celebration} />
      </section>
    </main>
  )
}
