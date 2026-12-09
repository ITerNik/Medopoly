import { isTaskTitle, maxTaskTextLength } from './party-data'
import type { RewardCategory } from './party-data'

export interface SharedTask {
  category: RewardCategory
  title?: string
  text: string
}

export const taskHashPrefix = '#task='
const maxPayloadBytes = 8_000

export async function makeTaskLink(task: SharedTask): Promise<string> {
  if (!task.text.trim() || task.text.length > maxTaskTextLength
    || (task.title !== undefined && !isTaskTitle(task.title))) throw new Error('Invalid task')

  const json = JSON.stringify(task)
  let bytes = new TextEncoder().encode(json)
  let format = 'u'

  if (typeof CompressionStream === 'function') {
    try {
      const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('deflate'))
      const compressed = new Uint8Array(await new Response(stream).arrayBuffer())
      if (compressed.length < bytes.length) {
        bytes = compressed
        format = 'z'
      }
    } catch {
      // The uncompressed link still works.
    }
  }

  const code = btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
  const url = new URL(import.meta.env.BASE_URL, document.baseURI)
  url.hash = `task=${format}.${code}`
  return url.href
}

async function decodeCompressed(bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  const reader = stream.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let text = ''
  let size = 0

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) return text + decoder.decode()
      size += value.byteLength
      if (size > maxPayloadBytes) throw new Error('Task is too large')
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    await reader.cancel().catch(() => undefined)
  }
}

export async function readTaskLink(hash: string): Promise<SharedTask> {
  const encoded = hash.slice(taskHashPrefix.length)
  if (encoded.length > Math.ceil(maxPayloadBytes * 4 / 3) + 2) throw new Error('Task link is too large')
  const match = /^([uz])\.([A-Za-z0-9_-]+)$/.exec(encoded)
  if (!match) throw new Error('Invalid task link')

  const binary = atob(match[2].replaceAll('-', '+').replaceAll('_', '/'))
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0))
  const text = match[1] === 'z'
    ? await decodeCompressed(bytes)
    : new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  const task: unknown = JSON.parse(text)
  if (!task || typeof task !== 'object' || !('category' in task) || !('text' in task)
    || (task.category !== 'tasks' && task.category !== 'games')
    || typeof task.text !== 'string' || !task.text.trim() || task.text.length > maxTaskTextLength) {
    throw new Error('Invalid task')
  }
  const title = 'title' in task ? task.title : undefined
  if (title !== undefined && !isTaskTitle(title)) throw new Error('Invalid task title')
  return { category: task.category, text: task.text, title }
}
