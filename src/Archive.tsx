import { Lineup } from './Lineup'
import { LeagueSelect } from './LeagueSelect'
import { useState } from 'react'
import {
  Search,
  Trash2,
  Radio,
  CalendarDays,
  Clock3,
  Bookmark,
  ChevronRight,
} from 'lucide-react'
import {
  elapsed,
  matchEvents,
  matchTitle,
  setClock,
  statusText,
  time,
  type Data,
} from './domain'
import { Empty, Modal, Badge } from './ui'
import { EventList, updateMatch } from './Events'
import type { Save } from './useWorkspace'
import { useNow } from './Live'
export function Archive({
  data,
  save,
  notify,
  go,
}: {
  data: Data
  save: Save
  notify: (s: string) => void
  go: () => void
}) {
  const [filter, filterBy] = useState('*')
  const [query, Q] = useState(''),
    [id, S] = useState(''),
    selected = data.matches.find((m) => m.id === id)
  const now = useNow(data.matches.some((m) => m.clock.status === 'running'))
  const matches = [...data.matches]
    .reverse()
    .filter((m) => filter === '*' || (m.league?.id ?? '') === filter)
    .filter((m) =>
      (m.home.name + ' ' + m.away.name)
        .toLocaleLowerCase('it')
        .includes(query.trim().toLocaleLowerCase('it')),
    )
  async function reopen() {
    if (!selected) return
    const active = data.matches.find((m) => m.id === data.active)
    if (
      active &&
      active.id !== selected.id &&
      active.clock.status !== 'stopped' &&
      !confirm('Archiviare la sessione corrente per riaprire questa partita?')
    )
      return
    if (
      await save((d) => {
        if (d.active && d.active !== id) {
          const old = updateMatch(d, d.active)
          old.clock = setClock(old.clock, 'stopped')
        }
        d.active = id
      })
    ) {
      S('')
      go()
    }
  }
  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Archivio partite</h1>
          <p>{data.matches.length} partite salvate sul dispositivo</p>
        </div>
      </div>
      <section className="panel">
        <div className="sectionhead">
          <h2>Le tue partite</h2>
        </div>
        <LeagueSelect
          all
          leagues={data.leagues}
          value={filter}
          choose={filterBy}
        />
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Cerca per squadra"
            placeholder="Cerca per squadra"
            value={query}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
        {matches.length ? (
          matches.map((m) => (
            <button className="matchrow" key={m.id} onClick={() => S(m.id)}>
              <Badge team={m.home} />
              <div>
                <strong>
                  {m.home.name} – {m.away.name}
                  {m.league && ' · ' + m.league.name}
                </strong>
                <small>
                  <CalendarDays size={13} />
                  {new Date(m.created).toLocaleDateString('it-IT')}
                  <Clock3 size={13} />
                  {time(elapsed(m.clock, now) / 1000)}
                  <Bookmark size={13} />
                  {matchEvents(m).length}
                </small>
              </div>
              <span className="count">{statusText[m.clock.status]}</span>
              <ChevronRight size={16} />
            </button>
          ))
        ) : (
          <Empty
            title={
              query ? 'Nessuna partita trovata' : 'Nessuna partita in archivio'
            }
          >
            {query
              ? 'Prova con il nome dell’altra squadra.'
              : 'Le partite vengono salvate automaticamente appena le prepari.'}
          </Empty>
        )}
      </section>
      {selected && (
        <Modal title={matchTitle(selected)} close={() => S('')}>
          <p className="intro">
            {new Date(selected.created).toLocaleString('it-IT')} ·{' '}
            {statusText[selected.clock.status]} ·{' '}
            {time(elapsed(selected.clock, now) / 1000)}
          </p>
          <h3>Distinta della partita</h3>
          <Lineup match={selected} />
          <EventList m={selected} save={save} notify={notify} all />
          <button className="primary" onClick={() => void reopen()}>
            <Radio size={17} />
            Apri in Live
          </button>
          <button
            className="danger"
            onClick={async () => {
              if (
                confirm(
                  'Eliminare definitivamente la partita e tutti i suoi eventi?',
                ) &&
                (await save((d) => {
                  d.matches = d.matches.filter((m) => m.id !== id)
                  if (d.active === id) d.active = null
                }))
              ) {
                S('')
                notify('Partita eliminata')
              }
            }}
          >
            <Trash2 size={15} />
            Elimina partita
          </button>
        </Modal>
      )}
    </>
  )
}
