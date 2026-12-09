import { useState } from 'react'
import { auctionStepFor, totalCityPrice } from './economy'
import { startBonusFor } from './party-data'
import type { CardSet, Team } from './party-data'
import { readGame, saveGame } from './party-state'
import type { SavedGame } from './party-state'
import { auctionAction, buyCity, buyOutCity, completeCard, declineBuyout, endTurn, finishCasino, move,
  newParty, playCasino, startAuction, undoTurn } from './turn'
import type { Party } from './turn'
import { Board } from './components/Board'
import { CardSetEditor } from './components/CardSetEditor'
import { GameMenu } from './components/GameMenu'
import { GameSetup } from './components/GameSetup'
import { TurnPanel } from './components/TurnPanel'
import '../styles/session.css'

type Screen = { kind: 'home' } | { kind: 'edit'; set?: CardSet }
  | { kind: 'setup'; set: CardSet } | { kind: 'play' }

export function Game() {
  const [game, setGame] = useState(readGame)
  const [screen, setScreen] = useState<Screen>({ kind: game.party ? 'play' : 'home' })
  const [storageFailed, setStorageFailed] = useState(false)
  const [turnRevision, setTurnRevision] = useState(0)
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

  function updateParty(change: (party: Party) => Party) {
    if (game.party) {
      const next = change(game.party)
      if (next !== game.party) updateGame({ ...game, party: next })
    }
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
    return (
      <div className="game-screen">
        <GameMenu party={party} onHome={home} onUndo={() => {
          updateParty(undoTurn)
          setTurnRevision(revision => revision + 1)
        }} onRestart={() => setScreen({
          kind: 'setup',
          set: game.sets.find(set => set.id === party.config.cardSet.id) ?? party.config.cardSet,
        })} />
        <div>
          {warning}
          <TurnPanel key={turnRevision} party={party}
            onMove={steps => updateParty(current => move(current, steps))}
            onBuy={() => updateParty(buyCity)}
            onBuyout={() => updateParty(buyOutCity)}
            onDeclineBuyout={() => updateParty(declineBuyout)}
            onDecline={() => updateParty(startAuction)}
            onBid={bid => updateParty(current => auctionAction(current, bid))}
            onCompleteCard={outcome => updateParty(current => completeCard(current, outcome))}
            onCasinoSpin={stake => updateParty(current => playCasino(current, stake))}
            onCasinoFinish={() => updateParty(finishCasino)}
            onEndTurn={() => updateParty(endTurn)} />
        </div>
        <Board party={party} />
      </div>
    )
  }

  return (
    <main className="setup-shell">
      <header className="setup-hero"><h1>Мёдополия</h1></header>
      <section className="setup-form card-library">
        {warning}
        {party && <button type="button" className="session-button primary" onClick={() => setScreen({ kind: 'play' })}>
          Продолжить партию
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
