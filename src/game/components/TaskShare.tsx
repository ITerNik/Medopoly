import { useEffect, useState } from 'react'
import { Copy, QrCode } from 'lucide-react'
import { makeTaskLink } from '../task-link'
import type { SharedTask } from '../task-link'

export function TaskShare({ category, title, text }: SharedTask) {
  const [link, setLink] = useState('')
  const [qr, setQr] = useState('')
  const [showQr, setShowQr] = useState(false)
  const [loadingQr, setLoadingQr] = useState(false)
  const [manualCopy, setManualCopy] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    let active = true
    void makeTaskLink({ category, title, text }).then(url => {
      if (active) setLink(url)
    }).catch(() => {
      if (active) setStatus('Не удалось подготовить ссылку на задание.')
    })
    return () => { active = false }
  }, [category, title, text])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link)
      setManualCopy(false)
      setStatus('Ссылка скопирована.')
    } catch {
      setManualCopy(true)
      setStatus('Скопируй выделенную ссылку вручную.')
    }
  }

  async function toggleQr() {
    if (showQr || qr) {
      setShowQr(!showQr)
      return
    }
    setLoadingQr(true)
    setStatus('')
    try {
      const { toDataURL } = await import('qrcode')
      const image = await toDataURL(link, { width: 360, margin: 4, errorCorrectionLevel: 'L' })
      setQr(image)
      setShowQr(true)
    } catch {
      setStatus('Не удалось создать QR-код. Можно отправить ссылку.')
    } finally {
      setLoadingQr(false)
    }
  }

  return (
    <section className="task-share" aria-label="Передать задание">
      <p>Передай задание одному игроку команды.</p>
      <div className="turn-controls">
        <button data-dialog-focus type="button" className="session-button primary task-share-button" disabled={!link || loadingQr}
          aria-expanded={showQr} aria-controls="task-qr" onClick={() => void toggleQr()}>
          <QrCode size={18} aria-hidden="true" />
          {loadingQr ? 'Готовим QR…' : showQr ? 'Скрыть QR' : 'Показать QR'}
        </button>
        <button type="button" className="session-button secondary task-share-button" disabled={!link}
          onClick={() => void copyLink()}>
          <Copy size={18} aria-hidden="true" />
          Скопировать ссылку
        </button>
      </div>
      <div id="task-qr" hidden={!showQr} className="task-qr">
        {qr && <img src={qr} alt="QR-код для открытия задания на телефоне" />}
      </div>
      {manualCopy && (
        <label className="task-link-field">Ссылка на задание
          <input type="text" readOnly autoFocus value={link} onFocus={event => event.currentTarget.select()} />
        </label>
      )}
      {status && <p className="task-share-status" role="status">{status}</p>}
    </section>
  )
}
