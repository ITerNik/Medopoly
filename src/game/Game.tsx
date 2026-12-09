import { useCallback, useState } from 'react'
import { auctionStepFor, totalCityPrice } from './economy'
import { playGameSound } from './game-sound'
import type { GameSound } from './game-sound'
import { startBonusFor } from './party-data'
import type { CardSet, Team } from './party-data'
import { readGame, saveGame } from './party-state'
import type { SavedGame } from './party-state'
import { teamScores } from './scoring'
import { auctionAction, buyCity, buyOutCity, completeCard, declineBuyout, endTurn, finishCasino, move,
  newParty, playCasino, startAuction, switchRewardCard, undoTurn } from './turn'
import type { DicePair, Party } from './turn'
import { Board } from './components/Board'
import { CardSetEditor } from './components/CardSetEditor'
import { GameMenu } from './components/GameMenu'
import { GameSetup } from './components/GameSetup'
import type { TokenMotion } from './components/MovingToken'
import { TeamSidebar } from './components/TeamSidebar'
import { TurnPanel } from './components/TurnPanel'
import { WinnerScreen } from './components/WinnerScreen'
import '../styles/session.css'
import '../styles/arcade-motion.css'

type Screen = { kind: 'home' } | { kind: 'edit'; set?: CardSet }
  | { kind: 'setup'; set: CardSet } | { kind: 'play' }

export function Game() {
  const [game, setGame] = useState(readGame)
  const [screen, setScreen] = useState<Screen>({ kind: game.party ? 'play' : 'home' })
  const [storageFailed, setStorageFailed] = useState(false)
  const [turnRevision, setTurnRevision] = useState(0)
  const [motion, setMotion] = useState<TokenMotion | null>(null)
  const finishMotion = useCallback(() => setMotion(null), [])
  const home = () => setScreen({ kind: 'home' })

  function updateGame(next: SavedGame) {
    setStorageFailed(!saveGame(next))
    setGame(next)
  }

  function saveSet(set: CardSet) {
    const sets = game.sets.some(current => current.id === set.id)
      ? game.sets.map(current => current.id === set.id ? set : current)
      : [...game.sets, set]
    updateGame({ ...game, sets })
    home()
  }

  function start(set: CardSet, teams: Team[]) {
    updateGame({ ...game, party: newParty({ cardSet: set, teams }) })
    setScreen({ kind: 'play' })
  }

  function updateParty(change: (party: Party) => Party, sound?: GameSound) {
    if (game.party) {
      const next = change(game.party)
      if (next !== game.party) {
        if (sound) playGameSound(sound)
        updateGame({ ...game, party: next })
      }
    }
  }

  function animateMove(party: Party, next: Party): boolean {
    const teamIndex = party.current
    const from = party.progress[teamIndex].cell
    const to = next.progress[teamIndex].cell
    if (from === to) return false
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      playGameSound('landing')
    } else {
      playGameSound('jump')
      setMotion({ teamIndex, from, to })
    }
    return true
  }

  function moveTeam(dice: DicePair, payForDiet?: boolean) {
    const party = game.party
    if (!party || motion) return
    const next = move(party, dice, payForDiet)
    if (next === party) return
    if (!animateMove(party, next)) playGameSound('miss')
    updateGame({ ...game, party: next })
  }

  const warning = storageFailed
    ? <p className="storage-warning" role="status">Браузер не смог сохранить изменения. Они доступны до перезагрузки.</p>
    : null

  if (screen.kind === 'edit') return <CardSetEditor initial={screen.set} onSave={saveSet} onBack={home} />
  if (screen.kind === 'setup') {
    const { set } = screen
    return <GameSetup setName={set.name} onStart={teams => start(set, teams)} onBack={home} />
  }

  const { party } = game
  if (screen.kind === 'play' && party) {
    if (party.resultsShown) {
      const scores = teamScores(party)
      const winners = scores.filter(score => score.points === scores[0].points)
      return <WinnerScreen winners={winners} onHome={home}
        onResume={() => updateParty(current => ({ ...current, resultsShown: false }))} />
    }

    return (
      <div className="game-screen">
        <TeamSidebar party={party} />
        <GameMenu
          party={party}
          moving={motion !== null}
          onHome={home}
          onShowResults={() => updateParty(current => ({ ...current, resultsShown: true }), 'victory')}
          onUndo={() => {
            updateParty(undoTurn)
            setTurnRevision(revision => revision + 1)
          }}
          onRestart={() => setScreen({
            kind: 'setup',
            set: game.sets.find(set => set.id === party.config.cardSet.id) ?? party.config.cardSet,
          })}
        />
        <div className="game-actions">
          {warning}
          <TurnPanel key={turnRevision} party={party} moving={motion !== null}
            onMove={moveTeam}
            onBuy={() => updateParty(buyCity, 'purchase')}
            onBuyout={() => updateParty(buyOutCity, 'purchase')}
            onDeclineBuyout={() => updateParty(declineBuyout)}
            onDecline={() => updateParty(startAuction)}
            onBid={bid => updateParty(current => auctionAction(current, bid), bid === null ? undefined : 'purchase')}
            onSwitchCard={() => updateParty(switchRewardCard, 'dice')}
            onCompleteCard={outcome => updateParty(current => {
              const next = completeCard(current, outcome)
              if (next !== current && !animateMove(current, next)) {
                const delta = next.progress[current.current].balance - current.progress[current.current].balance
                playGameSound(delta > 0 ? 'reward' : 'miss')
              }
              return next
            })}
            onCasinoSpin={stake => updateParty(current => playCasino(current, stake), 'spin')}
            onCasinoFinish={() => updateParty(finishCasino)}
            onEndTurn={() => updateParty(endTurn)} />
        </div>
        <Board party={party} motion={motion} onMotionEnd={finishMotion} />
      </div>
    )
  }

  return (
    <main className="setup-shell">
      <header className="setup-hero"><h1>Мёдополия</h1></header>
      <section className="setup-form card-library">
        {warning}
        {party && <button type="button" className="session-button primary" onClick={() => setScreen({ kind: 'play' })}>
          {party.resultsShown ? 'Открыть итоги' : 'Продолжить партию'}
        </button>}
        <header className="library-header">
          <h2>Наборы карточек</h2>
          <button type="button" className="session-button primary" onClick={() => setScreen({ kind: 'edit' })}>Создать набор</button>
        </header>
        {game.sets.length === 0 && <p>Создай набор КТД и игр, чтобы начать партию.</p>}
        {game.sets.map(set => (
          <article className="library-set" key={set.id}>
            <div>
              <h3>{set.name}</h3>
              <p>КТД: {set.decks.tasks.length} · Игры: {set.decks.games.length}</p>
              <p>Все города: {totalCityPrice(set).toLocaleString('ru')} кислинок</p>
              <p>Шаг аукциона: {auctionStepFor(set)} кислинок</p>
              <p>За «Вперед!»: {startBonusFor(set).toLocaleString('ru')} кислинок</p>
            </div>
            <div className="library-actions">
              <button type="button" className="session-button secondary" onClick={() => setScreen({ kind: 'edit', set })}>Редактировать</button>
              <button type="button" className="session-button primary" onClick={() => setScreen({ kind: 'setup', set })}>Новая партия</button>
            </div>
          </article>
        ))}
      </section>
    </main>
  )
}
