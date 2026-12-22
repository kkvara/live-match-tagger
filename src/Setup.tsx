import { Attendance } from './Attendance'
import { LeagueSelect } from './LeagueSelect'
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
  const [leagueId, setLeague] = useState(
    data.teams.length
      ? (data.teams[0].leagueId ?? '')
      : (data.leagues?.[0]?.id ?? ''),
  )
  const teamsIn = (id: string) =>
    data.teams.filter((t) => (t.leagueId ?? '') === id)
  const eligible = teamsIn(leagueId)
  const [home, H] = useState(eligible[0]?.id ?? ''),
    [away, A] = useState(eligible[1]?.id ?? ''),
    [busy, B] = useState(false)
  const [absences, setAbsences] = useState(new Map<string, string[]>())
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
        for (const t of teams) t.leagueId = leagueId || undefined
        d.teams.push(...teams)
      } else {
        const h = d.teams.find((t) => t.id === home),
          a = d.teams.find((t) => t.id === away)
        if (!h || !a) throw Error('Seleziona due squadre salvate.')
        teams = [h, a]
      }
      const match = createMatch(
        ...teams,
        Date.now(),
        d.leagues?.find((l) => l.id === leagueId),
      )
      if (!demo) {
        for (const side of ['home', 'away'] as const) {
          const team = match[side]
          const ids = absences.get(team.id)?.filter(id => team.players.some(p => p.id === id))
          if (ids?.length) (match.absent ??= {})[side] = ids
        }
      }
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
        <LeagueSelect
          leagues={data.leagues}
          value={leagueId}
          choose={(id) => {
            setLeague(id)
            H(teamsIn(id)[0]?.id ?? '')
            A(teamsIn(id)[1]?.id ?? '')
          }}
        />
        {eligible.length < 2 && (
          <p>
            Servono due squadre. Puoi creare campionati e assegnare le rose in
            Squadre.
          </p>
        )}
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
            {eligible.map((t) => (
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
            {eligible
              .filter((t) => t.id !== home)
              .map((t) => (
                <option value={t.id} key={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </label>
        <p className="hint">Presenze solo per questa partita. Apri una squadra per scegliere chi gioca.</p>
        {[home, away].map(id => {
          const team = eligible.find(t => t.id === id)
          return team && (
            <Attendance key={id} team={team} absent={absences.get(id)}
              change={update => setAbsences(prev => new Map(prev).set(id, update(prev.get(id) ?? [])))} />
          )
        })}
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
