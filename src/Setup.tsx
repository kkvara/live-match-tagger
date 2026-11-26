import { useState } from 'react'
import { ListPlus, Users, Play } from 'lucide-react'
import {
  createMatch,
  sampleTeams,
  setClock,
  type Data,
  type Team,
} from './domain'
import { Modal } from './ui'
import type { Save } from './useWorkspace'
export function Setup({
  data,
  save,
  close,
  manage,
  done,
}: {
  data: Data
  save: Save
  close: () => void
  manage: () => void
  done: () => void
}) {
  const [home, H] = useState(data.teams[0]?.id ?? ''),
    [away, A] = useState(data.teams[1]?.id ?? ''),
    [busy, B] = useState(false)
  async function create(demo = false) {
    if (busy) return
    const active = data.matches.find((m) => m.id === data.active)
    if (
      active &&
      active.clock.status !== 'stopped' &&
      !confirm(
        'Archiviare la partita corrente e preparare una nuova diretta? Il tempo raggiunto e gli eventi verranno conservati.',
      )
    )
      return
    B(true)
    const ok = await save((d) => {
      const old = d.matches.find((m) => m.id === d.active)
      if (old) old.clock = setClock(old.clock, 'stopped')
      let teams: [Team, Team]
      if (demo) {
        teams = sampleTeams()
        d.teams.push(...teams)
      } else {
        const h = d.teams.find((t) => t.id === home),
          a = d.teams.find((t) => t.id === away)
        if (!h || !a) throw Error('Seleziona due squadre salvate.')
        teams = [h, a]
      }
      const match = createMatch(...teams)
      d.matches.push(match)
      d.active = match.id
    })
    B(false)
    if (ok) done()
  }
  return (
    <Modal title="Nuova partita" close={close}>
      <p className="intro">Scegli le due rose da usare durante la diretta.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void create()
        }}
      >
        <label>
          Squadra di casa
          <select
            value={home}
            onChange={(e) => {
              H(e.target.value)
              if (e.target.value === away) A('')
            }}
          >
            <option value="">Seleziona squadra</option>
            {data.teams.map((t) => (
              <option value={t.id} key={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Squadra ospite
          <select value={away} onChange={(e) => A(e.target.value)}>
            <option value="">Seleziona squadra</option>
            {data.teams
              .filter((t) => t.id !== home)
              .map((t) => (
                <option value={t.id} key={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </label>
        <button type="button" className="linkbtn" onClick={manage}>
          <Users size={16} />
          Gestisci squadre e rose
        </button>
        <button
          disabled={!home || !away || home === away || busy}
          className="primary"
        >
          <Play size={16} />
          Prepara partita
        </button>
      </form>
      {!data.teams.length && (
        <div className="demobox">
          <strong>Vuoi provare subito?</strong>
          <p>
            Carica Portici e Lifeissoccer con due rose di esempio eliminabili.
          </p>
          <button
            className="softbtn"
            disabled={busy}
            onClick={() => void create(true)}
          >
            <ListPlus size={16} />
            Usa le squadre di esempio
          </button>
        </div>
      )}
    </Modal>
  )
}
