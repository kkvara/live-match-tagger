import Dexie, { type Table } from 'dexie'
import { emptyData, type Data } from './domain'
export interface Row {
  key: string
  revision: number
  data: Data
}
const db = new Dexie('live-match-tagger')
db.version(1).stores({ workspace: 'key' })
const table: Table<Row, string> = db.table('workspace')
export const initial = (): Row => ({
  key: 'local',
  revision: 0,
  data: emptyData(),
})
export async function read(): Promise<Row> {
  return (await table.get('local')) ?? initial()
}
export async function change(
  revision: number,
  edit: (data: Data) => void,
): Promise<Row> {
  return db.transaction('rw', table, async () => {
    const row = await read()
    if (revision !== row.revision)
      throw Error(
        'I dati sono cambiati in un’altra finestra. Ripeti l’operazione.',
      )
    edit(row.data)
    row.revision++
    await table.put(row)
    return row
  })
}
