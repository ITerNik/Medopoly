import { useState } from 'react'
import type { FormEvent } from 'react'
import { chanceLabels } from '../board-data'
import { emptyDecks, maxReward, maxStartBonus, maxTaskTextLength, maxTaskTitleLength } from '../party-data'
import type { CardSet, RewardCategory } from '../party-data'

const categories: RewardCategory[] = ['tasks', 'games']
interface Draft { title: string; text: string; amount: string }

export function CardSetEditor({ initial, onSave, onBack }: {
  initial?: CardSet
  onSave: (set: CardSet) => void
  onBack: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [auctionStep, setAuctionStep] = useState(initial?.auctionStep?.toString() ?? '')
  const [startBonus, setStartBonus] = useState(initial?.startBonus?.toString() ?? '')
  const source = initial?.decks ?? emptyDecks
  const [decks, setDecks] = useState<Record<RewardCategory, Draft[]>>(() => ({
    tasks: source.tasks.map(card => ({ ...card, title: card.title ?? '', amount: String(card.amount) })),
    games: source.games.map(card => ({ ...card, title: card.title ?? '', amount: String(card.amount) })),
  }))
  const [error, setError] = useState('')

  function edit(category: RewardCategory, change: (cards: Draft[]) => Draft[]) {
    setError('')
    setDecks(current => ({ ...current, [category]: change(current[category]) }))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim() || categories.some(category => decks[category].some(card => !card.text.trim()))) {
      setError('Заполни название набора и текст каждой карточки.')
      return
    }
    const cards = (category: RewardCategory) => decks[category].map(card => ({
      title: card.title.trim() || undefined, text: card.text.trim(), amount: Number(card.amount),
    }))
    onSave({
      id: initial?.id ?? crypto.randomUUID(),
      name: name.trim(),
      decks: { tasks: cards('tasks'), games: cards('games') },
      auctionStep: auctionStep ? Number(auctionStep) : undefined,
      startBonus: startBonus ? Number(startBonus) : undefined,
    })
  }

  return (
    <main className="setup-shell">
      <form className="setup-form" onSubmit={submit}>
        <h1>{initial ? 'Редактировать набор' : 'Новый набор карточек'}</h1>
        <label>Название набора<input required maxLength={70} value={name} onChange={event => {
          setName(event.target.value)
          setError('')
        }} /></label>
        <label className="auction-setting">Шаг аукциона, кислинки
          <input type="number" min={1} max={maxReward} step={1} value={auctionStep}
            placeholder="Автоматически" onChange={event => setAuctionStep(event.target.value)} />
        </label>
        <label className="bonus-setting">Бонус за «Вперед!», кислинки
          <input type="number" min={1} max={maxStartBonus} step={1} value={startBonus}
            placeholder="Автоматически" onChange={event => setStartBonus(event.target.value)} />
        </label>
        <div className="setup-decks">
          {categories.map(category => (
            <fieldset key={category} className="setup-section">
              <legend>{chanceLabels[category]}</legend>
              {decks[category].map((card, index) => (
                <div className="card-field" key={index}>
                  <label>Название карточки {index + 1}
                    <input value={card.title} placeholder="Необязательно" maxLength={maxTaskTitleLength} onChange={event => {
                      const title = event.target.value
                      edit(category, cards => cards.map((item, position) => position === index ? { ...item, title } : item))
                    }} />
                  </label>
                  <label>Текст задания
                    <textarea required value={card.text} rows={2} maxLength={maxTaskTextLength} onChange={event => {
                      const text = event.target.value
                      edit(category, cards => cards.map((item, position) => position === index ? { ...item, text } : item))
                    }} />
                  </label>
                  <div className="card-field-actions">
                    <label>Награда, кислинки
                      <input type="number" required min={0} max={maxReward} step={1} value={card.amount} onChange={event => {
                        const amount = event.target.value
                        edit(category, cards => cards.map((item, position) => position === index ? { ...item, amount } : item))
                      }} />
                    </label>
                    {decks[category].length > 1 && <button type="button" className="session-button secondary"
                      onClick={() => edit(category, cards => cards.filter((_, position) => index !== position))}>Удалить</button>}
                  </div>
                </div>
              ))}
              <button type="button" className="session-button secondary"
                onClick={() => edit(category, cards => [...cards, { title: '', text: '', amount: '100' }])}>Добавить карточку</button>
            </fieldset>
          ))}
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <footer className="setup-footer">
          <button type="button" className="session-button secondary" onClick={onBack}>Отмена</button>
          <button type="submit" className="session-button primary">Сохранить набор</button>
        </footer>
      </form>
    </main>
  )
}
