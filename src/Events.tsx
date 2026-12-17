import { useRef, useState } from 'react'
import {
  Bookmark,
  Undo2,
  Plus,
  Download,
  Copy,
  TriangleAlert,
  Pencil,
  Trash2,
  Flag,
  Check,
  FileText,
  ListVideo,
} from 'lucide-react'
import {
  actions,
  unknownPlayerName,
  chapters,
  matchEvents,
  matchTitle,
  description,
  generalTitles,
  parseTime,
  sporting,
  tickSeconds,
  time,
  uid,
  type Data,
  type Match,
  type Tag,
  type Action,
} from './domain'
import { ActionIcon, Modal } from './ui'
import type { Save } from './useWorkspace'
import { copyText, download } from './files'
export function updateMatch(d: Data, id: string): Match {
  const m = d.matches.find((x) => x.id === id)
  if (!m) throw Error('La partita non è più disponibile.')
  return m
}
export function EventList({
  m,
  save,
  notify,
  all = false,
}: {
  m?: Match
  save: Save
  notify: (s: string) => void
  all?: boolean
}) {
  const [edit, E] = useState<string | null>(null),
    [general, G] = useState(false),
    [exp, X] = useState(false)
  const events = m ? matchEvents(m).reverse() : [],
    visible = all ? events : events.slice(0, 20)
  const selected = m?.events.find((e) => e.id === edit)
  return (
    <section className="panel timeline">
      <div className="sectionhead">
        <h2>
          <ListVideo />
          {m && !all
            ? matchTitle(m)
            : all
              ? 'Eventi della partita'
              : 'Ultimi eventi'}
        </h2>
        <span className="count">{events.length}</span>
      </div>
      <div className="timeline-tools">
        <button className="linkbtn" disabled={!m} onClick={() => G(true)}>
          <Plus size={15} />
          Evento generale
        </button>
        <button
          className="linkbtn"
          disabled={!events.length}
          aria-label="Annulla ultimo evento"
          onClick={async () => {
            const last = events[0]
            if (
              m &&
              (await save((d) => {
                const match = updateMatch(d, m.id)
                if (matchEvents(match).at(-1)?.id !== last.id)
                  throw Error('Elenco aggiornato. Riprova.')
                match.events = match.events.filter((e) => e.id !== last.id)
              }))
            )
              notify('Ultimo evento annullato')
          }}
        >
          <Undo2 size={15} />
          Annulla
        </button>
      </div>
      {!visible.length ? (
        <div className="timelineempty">
          <span>
            <Bookmark size={24} />
          </span>
          <strong>Nessun evento registrato</strong>
          <p>I capitoli della diretta appariranno qui.</p>
        </div>
      ) : (
        <div className="entries">
          {visible.map((e) => (
            <button
              key={e.id}
              className="entry"
              onClick={() => E(e.id)}
              aria-label={'Modifica ' + time(e.seconds) + ' ' + description(e)}
            >
              <time>{time(e.seconds)}</time>
              <span className="entryglyph">
                {e.kind === 'general' ? (
                  <Flag size={16} />
                ) : (
                  <ActionIcon action={e.action} size={16} />
                )}
              </span>
              <span>{description(e)}</span>
              <Pencil size={13} />
            </button>
          ))}
        </div>
      )}
      {!all && events.length > 20 && (
        <p className="hint">
          Ultimi 20 di {events.length}. L’elenco completo è in Archivio.
        </p>
      )}
      <button className="exportbtn" disabled={!m} onClick={() => X(true)}>
        <FileText size={17} />
        Esporta capitoli YouTube
      </button>
      {m && general && (
        <GeneralForm m={m} save={save} notify={notify} close={() => G(false)} />
      )}
      {m && selected && (
        <EditEvent
          key={selected.id}
          m={m}
          tag={selected}
          save={save}
          close={() => E(null)}
          notify={notify}
        />
      )}
      {m && exp && <Export m={m} close={() => X(false)} />}
    </section>
  )
}
function GeneralForm({
  m,
  save,
  notify,
  close,
}: {
  m: Match
  save: Save
  notify: (s: string) => void
  close: () => void
}) {
  const [name, N] = useState(generalTitles[0]),
    [custom, C] = useState(''),
    [manual, T] = useState(''),
    [error, F] = useState(''),
    guard = useRef(false)
  async function add() {
    if (guard.current) return
    const now = Date.now(),
      title = (name === 'custom' ? custom : name).trim()
    if (!title) return
    let seconds: number | undefined
    try {
      seconds = manual.trim() ? parseTime(manual) : undefined
    } catch (e) {
      F((e as Error).message)
      return
    }
    guard.current = true
    const ok = await save((d) => {
      const match = updateMatch(d, m.id),
        original = tickSeconds(match, now)
      match.events.push({
        id: uid(),
        kind: 'general',
        seconds: seconds ?? original,
        original,
        created: now,
        title,
      })
    })
    guard.current = false
    if (ok) {
      notify('Capitolo registrato')
      close()
    }
  }
  return (
    <Modal title="Evento generale" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void add()
        }}
      >
        <label>
          Capitolo
          <select value={name} onChange={(e) => N(e.target.value)}>
            {generalTitles.map((x) => (
              <option key={x}>{x}</option>
            ))}
            <option value="custom">Capitolo personalizzato</option>
          </select>
        </label>
        {name === 'custom' && (
          <label>
            Descrizione
            <input
              autoFocus
              required
              maxLength={180}
              value={custom}
              onChange={(e) => C(e.target.value)}
            />
          </label>
        )}
        <label>
          Minutaggio facoltativo
          <input
            placeholder="Tempo diretta alla conferma"
            value={manual}
            onChange={(e) => T(e.target.value)}
          />
        </label>
        <p className="hint">
          Per i capitoli generali l’anticipo è di 0 secondi.
        </p>
        {error && <p className="error">{error}</p>}
        <button className="primary">Registra capitolo</button>
      </form>
    </Modal>
  )
}
function EditEvent({
  m,
  tag,
  save,
  close,
  notify,
}: {
  m: Match
  tag: Tag
  save: Save
  close: () => void
  notify: (s: string) => void
}) {
  const [stamp, T] = useState(time(tag.seconds)),
    [title, N] = useState(tag.kind === 'general' ? tag.title : tag.custom),
    [team, S] = useState(tag.kind === 'sport' ? tag.teamId : m.home.id),
    [player, P] = useState(tag.kind === 'sport' ? tag.playerId : ''),
    [manualName, setManualName] = useState(
      tag.kind === 'sport' &&
        tag.playerId === null &&
        tag.playerName !== unknownPlayerName
        ? tag.playerName
        : '',
    ),
    [action, A] = useState<Action>(tag.kind === 'sport' ? tag.action : 'Tiro'),
    [error, F] = useState('')
  const roster = team === m.home.id ? m.home : m.away
  async function submit() {
    try {
      const seconds = parseTime(stamp)
      const edited: Tag =
        tag.kind === 'general'
          ? { ...tag, title: title.trim(), seconds }
          : {
              ...sporting(
                m,
                team,
                action,
                player,
                title,
                0,
                tag.created,
                manualName,
              ),
              id: tag.id,
              original: tag.original,
              seconds,
            }
      if (edited.kind === 'general' && !edited.title)
        throw Error('Scrivi una descrizione.')
      if (
        await save((d) => {
          const list = updateMatch(d, m.id).events,
            index = list.findIndex((e) => e.id === tag.id)
          if (index < 0) throw Error('Evento già eliminato.')
          list[index] = edited
        })
      ) {
        notify('Evento aggiornato')
        close()
      }
    } catch (e) {
      F((e as Error).message)
    }
  }
  return (
    <Modal title="Modifica evento" close={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <label>
          Minutaggio del capitolo
          <input required value={stamp} onChange={(e) => T(e.target.value)} />
        </label>
        <p className="hint">
          Tempo originale alla conferma · {time(tag.original)}
        </p>
        {tag.kind === 'sport' && (
          <>
            <label>
              Squadra
              <select
                value={team}
                onChange={(e) => {
                  setManualName('')
                  S(e.target.value)
                  P('')
                }}
              >
                {[m.home, m.away].map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Azione
              <select
                value={action}
                onChange={(e) => A(e.target.value as Action)}
              >
                {actions.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <label>
              Giocatore
              <select
                required
                value={player === null ? 'unknown' : player && 'id:' + player}
                onChange={(e) =>
                  P(
                    e.target.value === 'unknown'
                      ? null
                      : e.target.value.slice(3),
                  )
                }
              >
                <option value="">Seleziona giocatore</option>
                <option value="unknown">
                  Fuori rosa / {unknownPlayerName}
                </option>
                {roster.players.map((p) => (
                  <option key={p.id} value={'id:' + p.id}>
                    {p.number === null ? '' : p.number + ' · '}{p.name}
                  </option>
                ))}
              </select>
            </label>
            {player === null && (
              <label>
                Nome fuori rosa (facoltativo)
                <input
                  maxLength={100}
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {(tag.kind === 'general' || action === 'Altro') && (
          <label>
            Descrizione
            <input
              required
              maxLength={180}
              value={title}
              onChange={(e) => N(e.target.value)}
            />
          </label>
        )}
        {error && <p className="error">{error}</p>}
        <button className="primary">Salva modifiche</button>
      </form>
      <button
        className="danger"
        onClick={async () => {
          if (
            confirm('Eliminare questo evento?') &&
            (await save((d) => {
              const match = updateMatch(d, m.id)
              match.events = match.events.filter((e) => e.id !== tag.id)
            }))
          ) {
            close()
            notify('Evento eliminato')
          }
        }}
      >
        <Trash2 size={16} />
        Elimina evento
      </button>
    </Modal>
  )
}
function Export({ m, close }: { m: Match; close: () => void }) {
  const { text, warnings, count } = chapters(m),
    [copied, C] = useState(false),
    [error, F] = useState('')
  return (
    <Modal title="Esporta capitoli YouTube" close={close}>
      <p className="intro">{count} capitoli</p>
      <label>
        Anteprima del testo
        <textarea
          className="exporttext"
          readOnly
          value={text}
          rows={9}
          onFocus={(e) => e.target.select()}
        />
      </label>
      {warnings.length > 0 && (
        <div className="warnings">
          <strong>
            <TriangleAlert size={16} />
            Verifica i capitoli
          </strong>
          <ul>
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}
      {error && <p className="error">{error}</p>}
      <div className="twobtn">
        <button
          className="primary"
          disabled={!text}
          onClick={async () => {
            try {
              await copyText(text)
              C(true)
            } catch (e) {
              F((e as Error).message)
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? 'Copiato' : 'Copia capitoli'}
        </button>
        <button
          className="softbtn"
          disabled={!text}
          onClick={() =>
            download(
              'capitoli-' +
                new Date(m.created).toISOString().slice(0, 10) +
                '.txt',
              text,
              'text/plain;charset=utf-8',
            )
          }
        >
          <Download />
          Scarica TXT
        </button>
      </div>
    </Modal>
  )
}
