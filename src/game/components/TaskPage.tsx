import { useEffect, useState } from 'react'
import { ClipboardCheck, Dices } from 'lucide-react'
import { chanceLabels } from '../board-data'
import { readTaskLink } from '../task-link'
import type { SharedTask } from '../task-link'
import { ArcadeBurst } from './ArcadeBurst'
import '../../styles/task-page.css'

export function TaskPage({ hash }: { hash: string }) {
  const [task, setTask] = useState<SharedTask | null>(null)
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    let active = true
    void readTaskLink(hash).then(result => {
      if (active) setTask(result)
    }).catch(() => {
      if (active) setInvalid(true)
    })
    return () => { active = false }
  }, [hash])

  const Icon = task?.category === 'games' ? Dices : ClipboardCheck

  return (
    <main className="task-page" data-category={task?.category}>
      <section className={`task-surface${task ? ' task-revealed' : ''}`} aria-live="polite">
        {task ? (
          <>
            <header className="task-hero">
              <span className="task-burst left"><ArcadeBurst /></span>
              <span className="task-burst right"><ArcadeBurst /></span>
              <span className="task-emblem"><Icon aria-hidden="true" /></span>
              {task.title && <p className="task-category">{chanceLabels[task.category]}</p>}
              <h1>{task.title ?? chanceLabels[task.category]}</h1>
            </header>
            <p className="task-text">{task.text}</p>
          </>
        ) : (
          <div className="task-placeholder">
            <h1>Карточка задания</h1>
            <p>{invalid ? 'Не удалось открыть карточку. Попроси ведущего прислать ссылку ещё раз.' : 'Открываем задание…'}</p>
          </div>
        )}
      </section>
    </main>
  )
}
