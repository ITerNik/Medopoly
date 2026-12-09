import { useEffect, useState } from 'react'
import { chanceLabels } from '../board-data'
import { readTaskLink } from '../task-link'
import type { SharedTask } from '../task-link'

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

  return (
    <main className="setup-shell task-page">
      <section className="setup-form" aria-live="polite">
        <h1>{task ? chanceLabels[task.category] : 'Карточка задания'}</h1>
        {task
          ? <p className="task-text">{task.text}</p>
          : <p>{invalid ? 'Не удалось открыть карточку. Попроси ведущего прислать ссылку ещё раз.' : 'Открываем задание…'}</p>}
      </section>
    </main>
  )
}
