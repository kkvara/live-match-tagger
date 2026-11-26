import { useCallback, useEffect, useRef, useState } from 'react'
import { change, read, type Row } from './storage'
import type { Data } from './domain'
export type Save = (edit: (d: Data) => void) => Promise<boolean>
export function useWorkspace() {
  const [row, setRow] = useState<Row | null>(null),
    [error, setError] = useState(''),
    current = useRef<Row | null>(null)
  const channel = useRef<BroadcastChannel | null>(null),
    queue = useRef(Promise.resolve())
  const accept = useCallback((r: Row) => {
    if (!current.current || r.revision >= current.current.revision) {
      current.current = r
      setRow(r)
    }
  }, [])
  const refresh = useCallback(async () => {
    try {
      accept(await read())
    } catch {
      setError(
        'Impossibile aprire il database locale. Verifica lo spazio disponibile e ricarica.',
      )
    }
  }, [accept])
  useEffect(() => {
    void refresh()
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('match-tagger')
      channel.current.onmessage = refresh
    }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      channel.current?.close()
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [refresh])
  const save: Save = (edit) => {
    const task = queue.current.then(async () => {
      try {
        if (!current.current) return false
        const next = await change(current.current.revision, edit)
        accept(next)
        channel.current?.postMessage(next.revision)
        return true
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Salvataggio non riuscito.')
        await refresh()
        return false
      }
    })
    queue.current = task.then(() => {})
    return task
  }
  return { data: row?.data, save, error, setError, refresh }
}
