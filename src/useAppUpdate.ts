import { useEffect, useState } from 'react'
import type { Save } from './useWorkspace'

// Workbox is configured for prompt mode. Only reload the requesting window.
function waitFor(worker: ServiceWorker, target: 'installed' | 'activated') {
  return new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => finish(false), 30000)
    function finish(ok: boolean) {
      clearTimeout(timeout)
      worker.removeEventListener('statechange', check)
      if (ok) resolve()
      else reject(Error('Aggiornamento non completato. Riprova.'))
    }
    function check() {
      if (worker.state === target) finish(true)
      else if (worker.state === 'redundant') finish(false)
    }
    worker.addEventListener('statechange', check)
    check()
  })
}

export function useAppUpdate(save: Save) {
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const supported = import.meta.env.PROD && location.protocol !== 'file:' &&
    'serviceWorker' in navigator

  useEffect(() => {
    if (!supported) return
    let disposed = false
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!disposed && reg?.waiting) setReady(true)
    }).catch(() => setMessage('Verifica non disponibile. Riprova online.'))
    return () => { disposed = true }
  }, [supported])

  async function run() {
    setBusy(true)
    setMessage(ready ? 'Salvataggio in corso…' : 'Ricerca in corso…')
    try {
      const reg = await navigator.serviceWorker.getRegistration()
      if (!reg?.active) throw Error()
      if (ready && reg.waiting) {
        const worker = reg.waiting
        // Queue a checkpoint behind pending edits in the same IndexedDB transaction pipeline.
        if (!(await save(() => {}))) {
          setMessage('Salvataggio non riuscito. Aggiornamento sospeso.')
          return
        }
        setMessage('Aggiornamento in corso…')
        worker.postMessage({ type: 'SKIP_WAITING' })
        await waitFor(worker, 'activated')
        location.reload()
        return
      }
      if (!reg.waiting && !reg.installing) await reg.update()
      if (reg.installing) await waitFor(reg.installing, 'installed')
      setReady(!!reg.waiting)
      setMessage(reg.waiting ? '' : 'Hai già la versione più recente.')
    } catch {
      setReady(false)
      setMessage('Aggiornamento non riuscito. Controlla la connessione e riprova.')
    } finally {
      setBusy(false)
    }
  }
  return { supported, ready, busy, message, run }
}
