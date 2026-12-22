import { useState, useRef } from 'react'
import { Pencil, Plus } from 'lucide-react'
import {
  matchPlayers,
  noteKey,
  saveLineup,
  uid,
  type Match,
  type Player,
  type Side,
} from './domain'
import { Modal } from './ui'
import type { Save } from './useWorkspace'

type Target = { side: Side; player?: Player }
const labels = [
  'Rosso',
  'Arancione',
  'Giallo',
  'Verde',
  'Blu',
  'Viola',
  'Nero',
  'Bianco',
]
const colours = ['🔴', '🟠', '🟡', '🟢', '🔵', '🟣', '⚫', '⚪']
const hints = [
  'Scarpe',
  'Felpa',
  'Maglia',
  'Pantaloncini',
  'Calzettoni',
  'Capelli',
]

// Legacy records only have a display label. Preserve it until explicitly edited.
function parts(p?: Player) {
  const full = p?.name ?? ''
  const prefix = full.match(
    /^(?:(?:di|de|del|della|lo|la|da|van|scotto di)\s+)?\S+/i,
  )?.[0]
  const surname = p?.surname || prefix || ''
  return { surname, given: full.slice(surname.length).trim() }
}

export function Lineup({
  match,
  save,
  onPick,
  selected,
}: {
  match: Match
  save?: Save
  onPick?: (s: Side, id: string) => void
  selected?: string
}) {
  const [edit, setEdit] = useState<Target | null>(null)
  return (
    <>
      <div className="lineup">
        {(['home', 'away'] as const).map((side) => {
          const t = match[side]
          const absent = match.absent?.[side] ?? []
          return (
            <section key={side} aria-label={'Distinta ' + t.name}>
              <header style={{ borderColor: t.color }}>
                {t.name}
                <small>{t.players.length - absent.length}/{t.players.length}</small>
              </header>
              {matchPlayers(t, absent).map((p) => {
                const missing = absent.includes(p.id)
                const { surname, given } = parts(p)
                const key = noteKey(side, p.id)
                const note = match.notes?.[key]
                const content = (
                  <>
                    <span className="kit">{p.number ?? '—'}</span>
                    <span className="identity">
                      {given && <small>{given}</small>}
                      <strong>{surname}</strong>
                    </span>
                    {missing && <small className="identifier">Assente</small>}
                    {note && <span className="identifier">{note}</span>}
                  </>
                )
                return (
                  <div
                    key={p.id}
                    data-absent={missing}
                    className={
                      'line-card' + (key === selected ? ' picked' : '')
                    }
                  >
                    {onPick ? (
                      <button
                        className="person"
                        disabled={missing}
                        aria-label={
                          t.name + ' · ' + (p.number ?? '—') + ' ' + p.name
                        }
                        aria-pressed={key === selected}
                        onClick={() => onPick(side, p.id)}
                      >
                        {content}
                      </button>
                    ) : (
                      <div className="person">{content}</div>
                    )}
                    {save && (
                      <button
                        className="edit-kit"
                        aria-label={'Modifica ' + p.name}
                        onClick={() => setEdit({ side, player: p })}
                      >
                        <Pencil size={15} />
                      </button>
                    )}
                  </div>
                )
              })}
              {save && (
                <button
                  className="linkbtn"
                  aria-label={'Aggiungi a ' + t.name}
                  onClick={() => setEdit({ side })}
                >
                  <Plus size={15} />
                  Aggiungi
                </button>
              )}
            </section>
          )
        })}
      </div>
      {edit && save && (
        <Editor
          target={edit}
          match={match}
          save={save}
          close={() => setEdit(null)}
        />
      )}
    </>
  )
}

function Editor({
  target: { side, player },
  match,
  save,
  close,
}: {
  target: Target
  match: Match
  save: Save
  close: () => void
}) {
  const initial = parts(player)
  const [surname, S] = useState(initial.surname)
  const [given, G] = useState(initial.given)
  const [number, N] = useState(String(player?.number ?? ''))
  const [note, T] = useState(
    player ? (match.notes?.[noteKey(side, player.id)] ?? '') : '',
  )
  const [error, E] = useState('')
  const input = useRef<HTMLInputElement>(null)
  function suggest(text: string) {
    T(text.slice(0, 160))
    input.current?.focus()
    requestAnimationFrame(() => {
      const field = input.current
      if (field) field.setSelectionRange(field.value.length, field.value.length)
    })
  }
  const [busy, B] = useState(false)
  const team = match[side]
  return (
    <Modal
      title={player ? 'Modifica giocatore' : 'Aggiungi giocatore'}
      close={close}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (busy || !surname.trim()) return
          const num = number === '' ? null : Number(number)
          if (
            num !== null &&
            team.players.some((p) => p.id !== player?.id && p.number === num)
          ) {
            E('Numero già assegnato in questa distinta.')
            return
          }
          const changed =
            !player ||
            surname.trim() !== initial.surname ||
            given.trim() !== initial.given
          const p: Player = {
            id: player?.id ?? uid(),
            number: num,
            name: changed
              ? [surname.trim(), given.trim()].filter(Boolean).join(' ')
              : player.name,
            surname: changed ? surname.trim() : player.surname,
          }
          B(true)
          if (await save((d) => saveLineup(d, match.id, side, p, note))) close()
          else {
            E(
              'Salvataggio non riuscito. Verifica anche il numero nella rosa salvata.',
            )
            B(false)
          }
        }}
      >
        <strong>{team.name}</strong>
        <div className="kit-fields">
          <label>
            Cognome
            <input
              required
              maxLength={80}
              value={surname}
              onChange={(e) => S(e.target.value)}
            />
          </label>
          <label>
            Numero
            <input
              type="number"
              min="0"
              max="999"
              placeholder="—"
              value={number}
              onChange={(e) => N(e.target.value)}
            />
          </label>
        </div>
        <label>
          Nome
          <input
            maxLength={60}
            value={given}
            onChange={(e) => G(e.target.value)}
          />
        </label>
        <label>
          Nota per questa partita
          <input
            ref={input}
            placeholder="Es. scarpe rosse"
            maxLength={160}
            value={note}
            onChange={(e) => T(e.target.value)}
          />
        </label>
        <div className="quick-colors">
          {colours.map((c, i) => (
            <button
              type="button"
              aria-label={labels[i]}
              key={c}
              aria-pressed={note.startsWith(c)}
              onClick={() => {
                const rest = colours.some((x) => note.startsWith(x))
                  ? note.slice(2).trimStart()
                  : note
                suggest(note.startsWith(c) ? rest : c + ' ' + rest)
              }}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="quick-hints">
          {hints.map((h) => (
            <button
              type="button"
              key={h}
              onClick={() =>
                suggest([note.trim(), h].filter(Boolean).join(' ') + ' ')
              }
            >
              {h}
            </button>
          ))}
        </div>
        <p className="hint">
          La nota resta in questa partita e nel backup. Non compare nei
          capitoli.
        </p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button
          disabled={busy || !surname.trim() || note.length > 160}
          className="primary"
        >
          Salva in distinta
        </button>
      </form>
    </Modal>
  )
}
