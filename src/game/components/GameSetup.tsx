import { useState } from 'react'
import type { FormEvent } from 'react'
import { maxTeams, newTeam } from '../party-data'
import type { Team } from '../party-data'
import { TeamToken } from './TeamToken'

async function tokenImage(file: File): Promise<string> {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Выбери PNG, JPEG или WebP размером до 10 МБ.')
  }
  const image = await createImageBitmap(file)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 96
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Не удалось подготовить картинку.')
    const scale = 96 / Math.max(image.width, image.height)
    const width = image.width * scale
    const height = image.height * scale
    context.drawImage(image, (96 - width) / 2, (96 - height) / 2, width, height)
    return canvas.toDataURL('image/png')
  } finally {
    image.close()
  }
}

interface GameSetupProps {
  setName: string
  onStart: (teams: Team[]) => void
  onBack: () => void
}

export function GameSetup({ setName, onStart, onBack }: GameSetupProps) {
  const [count, setCount] = useState('2')
  const [teams, setTeams] = useState(() => Array.from({ length: maxTeams }, (_, index) => newTeam(index)))
  const [uploads, setUploads] = useState<number[]>([])
  const [imageErrors, setImageErrors] = useState<Record<number, string>>({})
  const shownCount = Math.max(0, Math.min(Number(count) || 0, maxTeams))

  function editTeam(index: number, patch: Partial<Team>) {
    setTeams(current => current.map((team, position) => position === index ? { ...team, ...patch } : team))
  }

  async function upload(index: number, file: File) {
    setUploads(current => [...current, index])
    setImageErrors(current => ({ ...current, [index]: '' }))
    try {
      editTeam(index, { image: await tokenImage(file) })
    } catch (error) {
      const message = error instanceof Error && error.name === 'Error' ? error.message : 'Не удалось прочитать картинку.'
      setImageErrors(current => ({ ...current, [index]: message }))
    } finally {
      setUploads(current => current.filter(position => index !== position))
    }
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (uploads.length) return
    onStart(teams.slice(0, shownCount).map((team, index) => ({
      ...team,
      name: team.name.trim() || newTeam(index).name,
    })))
  }

  return (
    <main className="setup-shell">
      <header className="setup-hero">
        <h1>Мёдополия</h1>
      </header>
      <form className="setup-form" onSubmit={start}>
        <h2>Команды</h2>
        <p>Набор карточек: {setName}</p>
        <fieldset className="setup-section">
          <legend>Команды</legend>
          <label className="team-count">
            Число команд
            <input type="number" value={count} min="1" max={maxTeams} step="1" required
              onChange={event => setCount(event.target.value)} />
          </label>
          <div className="team-fields">
            {teams.slice(0, shownCount).map((team, index) => (
              <div className="team-field" key={index}>
                <TeamToken team={team} index={index} />
                <label>
                  Название команды {index + 1}
                  <input value={team.name} maxLength={40}
                    onChange={event => editTeam(index, { name: event.target.value })} />
                </label>
                <label className="file-field">
                  Картинка фишки
                  <span className="file-picker">
                    <span aria-hidden="true">
                      {uploads.includes(index) ? 'Загрузка…' : team.image ? 'Заменить картинку' : 'Выбрать файл'}
                    </span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploads.includes(index)}
                      onChange={event => {
                        const file = event.currentTarget.files?.[0]
                        if (file) void upload(index, file)
                        event.currentTarget.value = ''
                      }} />
                  </span>
                </label>
                {team.image && <button type="button" className="session-button secondary" disabled={uploads.includes(index)}
                  onClick={() => editTeam(index, { image: null })}>Убрать картинку</button>}
                {imageErrors[index] && <p className="field-error" role="alert">{imageErrors[index]}</p>}
              </div>
            ))}
          </div>
        </fieldset>
        <footer className="setup-footer">
          <button type="button" className="session-button secondary" onClick={onBack}>На главную</button>
          <button type="submit" className="session-button primary" disabled={uploads.length > 0}>Начать игру</button>
        </footer>
      </form>
    </main>
  )
}
