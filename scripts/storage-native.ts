// Standalone distribution. Dexie schema version 1 maps to native IDB version 10.
import { emptyData, type Data } from '../src/domain'
import type { Row } from '../src/storage'
const connection = new Promise<IDBDatabase>((resolve, reject) => {
  const req = indexedDB.open('live-match-tagger', 10)
  req.onupgradeneeded = () => {
    const db = req.result
    if (!db.objectStoreNames.contains('workspace'))
      db.createObjectStore('workspace', { keyPath: 'key' })
  }
  req.onsuccess = () => {
    const db = req.result
    db.onversionchange = () => db.close()
    resolve(db)
  }
  req.onerror = () => reject(req.error)
})
const fresh = (): Row => ({ key: 'local', revision: 0, data: emptyData() })
export async function read(): Promise<Row> {
  const db = await connection
  return new Promise((resolve, reject) => {
    const tx = db.transaction('workspace', 'readonly'),
      req = tx.objectStore('workspace').get('local')
    req.onsuccess = () => resolve(req.result ?? fresh())
    req.onerror = () => reject(req.error)
  })
}
export async function change(
  revision: number,
  edit: (data: Data) => void,
): Promise<Row> {
  const db = await connection
  return new Promise((resolve, reject) => {
    const tx = db.transaction('workspace', 'readwrite'),
      store = tx.objectStore('workspace'),
      req = store.get('local')
    let result: Row, failure: unknown
    req.onsuccess = () => {
      try {
        result = req.result ?? fresh()
        if (result.revision !== revision)
          throw Error(
            'I dati sono cambiati in un’altra finestra. Ripeti l’operazione.',
          )
        edit(result.data)
        result.revision++
        store.put(result)
      } catch (e) {
        failure = e
        tx.abort()
      }
    }
    tx.oncomplete = () => resolve(result)
    tx.onabort = () =>
      reject(failure ?? tx.error ?? new Error('Scrittura annullata.'))
    tx.onerror = () => reject(tx.error)
  })
}
