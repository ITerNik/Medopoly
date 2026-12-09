import { useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { Game } from './game/Game'
import { TaskPage } from './game/components/TaskPage'
import { taskHashPrefix } from './game/task-link'
import './styles/base.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing root element')

function subscribeToHash(callback: () => void) {
  window.addEventListener('hashchange', callback)
  return () => window.removeEventListener('hashchange', callback)
}

function App() {
  const hash = useSyncExternalStore(subscribeToHash, () => window.location.hash)
  return hash.startsWith(taskHashPrefix) ? <TaskPage key={hash} hash={hash} /> : <Game />
}

createRoot(root).render(<App />)
