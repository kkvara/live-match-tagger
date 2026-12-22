import { LeagueSelect } from './LeagueSelect'
import { useRef, useState, type FormEvent } from 'react'
import { Plus, Pencil, Trash2, Shirt, ChevronRight, Check, Search } from 'lucide-react'
import { Badge, Empty, Modal } from './ui'
import {
  duplicateTeam,
  type League,
  saveTeamPlayer,
  uid,
  type Team,
  type Player,
  type Data,
} from './domain'
import type { Save } from './useWorkspace'
const colors = [
  '#2672c8',
  '#ae4c36',
  '#17885a',
  '#8156b5',
  '#ce8b19',
  '#405463',
]
function searchKey(value: string) {
  return value.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
}

export function Teams({
  data,
  save,
  notify,
}: {
  data: Data
  save: Save
  notify: (s: string) => void
}) {
  const [id, select] = useState<string | null>(null),
    [form, setForm] = useState<Team | null>(null)
  const [filter, filterBy] = useState('*')
  const [query, setQuery] = useState('')
  const term = searchKey(query)
  const [league, setLeague] = useState<League | null>(null)
  const [copyFrom, setCopyFrom] = useState<string | null>(null)
  const visible = data.teams.filter(
    (t) =>
      (filter === '*' || (t.leagueId ?? '') === filter) &&
      (!term || searchKey(t.name).includes(term)),
  )
  const team = visible.find((t) => t.id === id) ?? visible[0]
  const selectedLeague = data.leagues?.find((l) => l.id === filter)
  const duplicateName =
    !!league &&
    data.leagues?.some(
      (l) =>
        l.id !== league.id &&
        l.name.toLowerCase() === league.name.trim().toLowerCase(),
    )
  const sameTeam =
    !!form &&
    data.teams.some(
      (t) =>
        t.id !== form.id &&
        t.leagueId === form.leagueId &&
        t.name.toLowerCase() === form.name.trim().toLowerCase(),
    )
  function edit(t?: Team) {
    setCopyFrom(null)
    setForm(
      t
        ? { ...t }
        : {
            id: uid(),
            leagueId: selectedLeague?.id,
            name: '',
            color: colors[data.teams.length % colors.length],
            players: [],
          },
    )
  }
  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Gestione squadre</h1>
          <p>{data.teams.length} squadre salvate sul dispositivo</p>
        </div>
        <button className="darkbtn" onClick={() => edit()}>
          <Plus />
          Nuova squadra
        </button>
      </div>
      <div className="league-bar">
        <LeagueSelect
          all
          leagues={data.leagues}
          value={filter}
          choose={filterBy}
        />
        {selectedLeague && (
          <button
            className="softbtn"
            onClick={() => setLeague({ ...selectedLeague })}
          >
            Rinomina
          </button>
        )}
        <button
          className="softbtn"
          onClick={() => setLeague({ id: '', name: '' })}
        >
          <Plus size={16} />
          Nuovo campionato
        </button>
      </div>
      {league && (
        <Modal
          title={league.id ? 'Rinomina campionato' : 'Nuovo campionato'}
          close={() => setLeague(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (!league.name.trim() || duplicateName) return
              const next = { id: league.id || uid(), name: league.name.trim() }
              if (
                await save((d) => {
                  const existing = d.leagues?.find((l) => l.id === next.id)
                  if (existing) existing.name = next.name
                  else (d.leagues ??= []).push(next)
                })
              ) {
                filterBy(next.id)
                setLeague(null)
              }
            }}
          >
            <label>
              Nome campionato
              <input
                autoFocus
                required
                maxLength={80}
                value={league.name}
                onChange={(e) => setLeague({ ...league, name: e.target.value })}
              />
            </label>
            {duplicateName && <p role="alert">Campionato già esistente.</p>}
            <button
              className="primary"
              disabled={duplicateName || !league.name.trim()}
            >
              Salva campionato
            </button>
          </form>
        </Modal>
      )}
      <div className="columns">
        <section className="panel">
          <div className="sectionhead">
            <h2>Le tue squadre</h2>
            <small role="status">{visible.length} di {data.teams.length}</small>
          </div>
          <label className="search">
            <Search size={18} aria-hidden="true" />
            <input
              type="search"
              aria-label="Cerca squadra"
              placeholder="Cerca squadra"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          {!data.teams.length ? (
            <Empty title="Crea la prima squadra">
              Aggiungi il nome, scegli il colore e inserisci la rosa.
            </Empty>
          ) : !visible.length ? (
            <Empty title="Nessuna squadra trovata">
              <button
                className="softbtn"
                onClick={() => {
                  setQuery('')
                  filterBy('*')
                }}
              >
                Azzera filtri
              </button>
            </Empty>
          ) : (
            visible.map((t) => (
              <button
                key={t.id}
                className={'teamrow ' + (team?.id === t.id ? 'chosen' : '')}
                onClick={() => select(t.id)}
              >
                <Badge team={t} />
                <strong>
                  {t.name}
                  {filter === '*' && (
                    <small className="league-tag">
                      {data.leagues?.find((l) => l.id === t.leagueId)?.name ??
                        'Senza campionato'}
                    </small>
                  )}
                </strong>
                <small>{t.players.length} giocatori</small>
                <ChevronRight size={16} />
              </button>
            ))
          )}
        </section>
        {team && (
          <section className="panel">
            <div className="sectionhead">
              <h2>{team.name}</h2>
              <div className="flex gap-2">
                <button
                  className="icon"
                  aria-label="Modifica squadra"
                  onClick={() => edit(team)}
                >
                  <Pencil size={17} />
                </button>
                <button
                  className="icon"
                  aria-label="Elimina squadra"
                  onClick={async () => {
                    if (
                      confirm(
                        'Eliminare ' +
                          team.name +
                          ' dalle squadre salvate? Le partite già create conservano la loro rosa.',
                      )
                    )
                      await save((d) => {
                        d.teams = d.teams.filter((t) => t.id !== team.id)
                      })
                  }}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>
            <button
              className="linkbtn"
              onClick={() => {
                setCopyFrom(team.leagueId ?? '')
                setForm(
                  duplicateTeam(
                    team,
                    data.leagues?.find((l) => l.id !== team.leagueId)?.id,
                  ),
                )
              }}
            >
              Duplica in un altro campionato
            </button>
            <Roster key={team.id} team={team} save={save} notify={notify} />
          </section>
        )}
      </div>
      {form && (
        <Modal
          title={
            copyFrom !== null
              ? 'Duplica squadra'
              : data.teams.some((t) => t.id === form.id)
                ? 'Modifica squadra'
                : 'Nuova squadra'
          }
          close={() => setForm(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              if (
                !form.name.trim() ||
                sameTeam ||
                copyFrom === (form.leagueId ?? '')
              )
                return
              const ok = await save((d) => {
                const t = d.teams.find((t) => t.id === form.id)
                if (t) {
                  t.name = form.name.trim()
                  t.color = form.color
                  t.leagueId = form.leagueId
                } else d.teams.push({ ...form, name: form.name.trim() })
              })
              if (ok) {
                if (filter !== '*' || copyFrom !== null)
                  filterBy(form.leagueId ?? '')
                if (!searchKey(form.name).includes(term)) setQuery('')
                select(form.id)
                setForm(null)
                notify('Squadra salvata')
              }
            }}
          >
            <label>
              Nome squadra
              <input
                autoFocus
                required
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>
            <LeagueSelect
              leagues={data.leagues}
              value={form.leagueId ?? ''}
              choose={(v) => setForm({ ...form, leagueId: v || undefined })}
            />
            {sameTeam && (
              <p role="alert">Squadra già presente in questo campionato.</p>
            )}
            {copyFrom === (form.leagueId ?? '') && (
              <p>
                Scegli un altro campionato. Puoi crearlo dalla schermata
                Squadre.
              </p>
            )}
            <label>
              Colore identificativo
              <input
                type="color"
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
              />
            </label>
            <div className="swatches">
              {colors.map((c) => (
                <button
                  type="button"
                  key={c}
                  aria-label={'Scegli colore ' + c}
                  style={{ background: c }}
                  onClick={() => setForm({ ...form, color: c })}
                >
                  {form.color === c && <Check size={16} />}
                </button>
              ))}
            </div>
            <button
              className="primary"
              disabled={sameTeam || copyFrom === (form.leagueId ?? '')}
            >
              Salva squadra
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}
function Roster({
  team,
  save,
  notify,
}: {
  team: Team
  save: Save
  notify: (s: string) => void
}) {
  const [editing, setEditing] = useState(''),
    [num, setNum] = useState(''),
    [name, setName] = useState(''),
    [error, setError] = useState('')
  const focus = useRef<HTMLInputElement>(null)
  function clear() {
    setEditing('')
    setNum('')
    setName('')
    setError('')
    focus.current?.focus()
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    const p: Player = {
      id: editing || uid(),
      number: num === '' ? null : Number(num),
      name: name.trim(),
      surname: team.players.find(
        (x) => x.id === editing && x.name === name.trim(),
      )?.surname,
    }
    if (
      p.number !== null &&
      team.players.some((x) => x.id !== p.id && x.number === p.number)
    ) {
      setError('Numero di maglia già assegnato a questa squadra.')
      return
    }
    if (await save((d) => saveTeamPlayer(d, team.id, p))) {
      clear()
      notify('Giocatore salvato')
    }
  }
  return (
    <>
      <p className="subline">
        <Shirt size={16} /> Rosa · {team.players.length} giocatori
      </p>
      <small id="shirt-help">
        Puoi lasciare il numero vuoto e aggiungerlo durante la partita.
      </small>
      <form className="playerform" onSubmit={submit}>
        <label>
          Numero
          <input
            ref={focus}
            placeholder="—"
            aria-describedby="shirt-help"
            type="number"
            min="0"
            max="999"
            value={num}
            onChange={(e) => setNum(e.target.value)}
          />
        </label>
        <label>
          Giocatore
          <input
            required
            placeholder="Cognome Nome"
            maxLength={141}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <button
          className="darkbtn"
          aria-label={editing ? 'Salva giocatore' : 'Aggiungi giocatore'}
        >
          {editing ? <Check /> : <Plus />}
        </button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {editing && (
        <button className="linkbtn" onClick={clear}>
          Annulla modifica
        </button>
      )}
      {team.players.map((p) => (
        <div className="rosterrow" key={p.id}>
          <span className="shirt">{p.number ?? '—'}</span>
          <strong>{p.name}</strong>
          <button
            className="icon"
            aria-label={'Modifica ' + p.name}
            onClick={() => {
              setEditing(p.id)
              setNum(String(p.number ?? ''))
              setName(p.name)
              setError('')
              focus.current?.focus()
            }}
          >
            <Pencil size={15} />
          </button>
          <button
            className="icon"
            aria-label={'Elimina ' + p.name}
            onClick={async () => {
              if (
                confirm('Eliminare ' + p.name + ' dalla rosa?') &&
                (await save((d) => {
                  const t = d.teams.find((x) => x.id === team.id)!
                  t.players = t.players.filter((x) => x.id !== p.id)
                }))
              ) {
                if (editing === p.id) clear()
              }
            }}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
    </>
  )
}
