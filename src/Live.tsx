import { Attendance } from './Attendance'
import { Lineup } from './Lineup'
import { ClipboardList } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
  Timer,
  Play,
  Pause,
  Square,
  RotateCcw,
  Pencil,
  Check,
  Plus,
  Shirt,
  BookmarkPlus,
  Clock3,
  SlidersHorizontal,
  Radio,
} from 'lucide-react'
import {
  actions,
  matchPlayers,
  noteKey,
  eventPlayerName,
  unknownPlayerName,
  adjusted,
  correctClock,
  elapsed,
  parseTime,
  setClock,
  sporting,
  start,
  statusText,
  time,
  type Action,
  type Match,
  type Settings,
  type Team,
} from './domain'
import { ActionIcon, Badge, Modal } from './ui'
import { EventList, updateMatch } from './Events'
import type { Save } from './useWorkspace'
export function useNow(running: boolean) {
  const [n, S] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => S(Date.now())
    tick()
    if (!running) return
    const timer = setInterval(tick, 200)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])
  return n
}
export function Live({
  m,
  settings,
  save,
  setup,
  notify,
}: {
  m?: Match
  settings: Settings
  save: Save
  setup: () => void
  notify: (s: string) => void
}) {
  const [openLineup, showLineup] = useState(false)
  const [side, select] = useState<'home' | 'away'>('home'),
    [action, A] = useState<Action | null>(null),
    [playerId, P] = useState<string | null>(''),
    [manualName, setManualName] = useState(''),
    [custom, C] = useState(''),
    [fix, F] = useState(false)
  const [stamp, T] = useState(''),
    [error, E] = useState(''),
    [busy, B] = useState(false),
    guard = useRef(false)
  const status = m?.clock.status ?? 'idle',
    now = useNow(status === 'running'),
    seconds = m ? Math.floor(elapsed(m.clock, now) / 1000) : 0,
    team = m?.[side],
    absent = m?.absent?.[side] ?? [],
    unavailable = !!playerId && absent.includes(playerId),
    playerName = team && !unavailable && eventPlayerName(team, playerId, manualName),
    ready = !!(
      team &&
      action &&
      playerName &&
      (action !== 'Altro' || custom.trim())
    )
  useEffect(() => {
    if (unavailable) P('')
  }, [unavailable])
  const preview = ready
    ? (action === 'Altro' ? custom : action) +
      ' ' +
      team!.name +
      ' - ' +
      playerName
    : 'Seleziona azione e giocatore'
  async function clock(command: 'running' | 'paused' | 'stopped' | 'idle') {
    if (!m) {
      setup()
      return
    }
    if (
      command === 'idle' &&
      !confirm(
        'Azzerare il cronometro? Gli eventi registrati saranno conservati.',
      )
    )
      return
    const t = Date.now()
    await save((d) => {
      const x = updateMatch(d, m.id)
      if (command === 'running') start(x, t)
      else x.clock = setClock(x.clock, command, t)
    })
  }
  async function confirmEvent() {
    if (!ready || !m || !team || !action || guard.current) return
    guard.current = true
    B(true)
    const t = Date.now()
    const ok = await save((d) => {
      const match = updateMatch(d, m.id)
      if (playerId && match.absent?.[side]?.includes(playerId))
        throw Error('Il giocatore è assente.')
      match.events.push(
        sporting(
          match,
          team.id,
          action,
          playerId,
          custom,
          d.settings.offset,
          t,
          manualName,
        ),
      )
    })
    if (ok) {
      setManualName('')
      A(null)
      P('')
      C('')
      notify('Evento registrato')
      if (settings.haptic) navigator.vibrate?.(28)
    }
    B(false)
    guard.current = false
  }
  function teamButton(key: 'home' | 'away', t?: Team) {
    const active = !!m && side === key
    return (
      <button
        aria-pressed={active}
        className={'teambtn ' + (active ? 'selected' : '')}
        style={
          {
            '--club': t?.color ?? (key === 'home' ? '#3678b0' : '#b65b43'),
          } as CSSProperties
        }
        onClick={() => {
          if (!m) {
            setup()
            return
          }
          select(key)
          if (key !== side) {
            P('')
            setManualName('')
          }
        }}
      >
        <Badge team={t} />
        <span>
          <small>{key === 'home' ? 'Casa' : 'Ospiti'}</small>
          <strong>
            {t?.name ?? (key === 'home' ? 'Squadra di casa' : 'Squadra ospite')}
          </strong>
        </span>
        {active ? <Check size={16} /> : <span className="selectcircle" />}
      </button>
    )
  }
  return (
    <>
      <div className="pagehead">
        <div>
          <h1>Postazione live</h1>
          {m?.league && <p>{m.league.name}</p>}
          {!m && <p>Registra gli eventi della diretta</p>}
        </div>
        <button className="softbtn" onClick={setup}>
          <Plus size={16} />
          Nuova partita
        </button>
      </div>
      <section className="clockpanel" aria-label="Cronometro della diretta">
        <div className="pitch" aria-hidden="true">
          <i />
          <b />
          <span />
        </div>
        <div className="clockleft">
          <div className="timer-tools">
            {m && (
              <button
                className="sheet-clock"
                aria-label="Apri distinta"
                onClick={() => showLineup(true)}
              >
                <ClipboardList size={19} />
              </button>
            )}
            <div className="clocklabel">
              <Radio size={16} /> Minutaggio della diretta
            </div>
          </div>
          <div className="clockdigits">{time(seconds)}</div>
        </div>
        <div className="clockright">
          <div className={'status ' + status}>
            <i />
            {statusText[status]}
          </div>
          <div className="clockcontrols">
            <button
              className="start"
              disabled={status === 'running'}
              onClick={() => void clock('running')}
            >
              <Play size={15} />
              {status === 'paused' || status === 'stopped'
                ? 'Riprendi'
                : 'Avvia'}
            </button>
            <button
              disabled={status !== 'running'}
              onClick={() => void clock('paused')}
            >
              <Pause size={15} />
              Pausa
            </button>
            <button
              disabled={!m || status === 'idle' || status === 'stopped'}
              onClick={() => void clock('stopped')}
            >
              <Square size={13} />
              Stop
            </button>
            <button disabled={!m} onClick={() => void clock('idle')}>
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
        </div>
      </section>
      {m && openLineup && (
        <Modal
          title={'Distinta · ' + time(seconds)}
          close={() => showLineup(false)}
        >
          <Lineup match={m} save={save} />
        </Modal>
      )}
      <div className="workgrid">
        <section className="panel composer">
          <div className="sectionhead">
            <h2>
              <BookmarkPlus />
              Registra evento
            </h2>
            <button
              disabled={!m}
              className="icon"
              title="Correggi minutaggio"
              aria-label="Correggi minutaggio"
              onClick={() => {
                T(time(seconds))
                E('')
                F(true)
              }}
            >
              <SlidersHorizontal size={17} />
            </button>
          </div>
          <div className="block">
            <h3>Seleziona squadra</h3>
            <div className="twoteams">
              {teamButton('home', m?.home)}
              {teamButton('away', m?.away)}
            </div>
          </div>
          <div className="block">
            <h3>Azione</h3>
            <div className="actiongrid">
              {actions.map((a) => (
                <button
                  key={a}
                  disabled={!m}
                  aria-pressed={a === action}
                  className={'action ' + (a === action ? 'selected' : '')}
                  onClick={() => A(a)}
                >
                  <span className={'actionicon a' + actions.indexOf(a)}>
                    <ActionIcon action={a} />
                  </span>
                  {a}
                </button>
              ))}
            </div>
            {action === 'Altro' && (
              <label className="customfield">
                Descrizione dell’azione
                <input
                  autoFocus
                  maxLength={180}
                  value={custom}
                  onChange={(e) => C(e.target.value)}
                />
              </label>
            )}
          </div>
          <div className="block">
            {m && (
              <div
                className="view-tabs"
                role="group"
                aria-label="Visualizzazione giocatori"
              >
                {[false, true].map((mode) => (
                  <button
                    key={String(mode)}
                    aria-label={mode ? 'Distinta' : 'Giocatori per squadra'}
                    aria-pressed={!!settings.lineup === mode}
                    onClick={() =>
                      void save((d) => {
                        d.settings.lineup = mode
                      })
                    }
                  >
                    {mode ? 'Distinta' : 'Squadre'}
                  </button>
                ))}
              </div>
            )}
            {m && (
              <details className="presence-panel">
                <summary>Gestisci presenze</summary>
                <p className="hint">Le modifiche si salvano subito, solo per questa partita.</p>
                {(['home', 'away'] as const).map(s => (
                  <Attendance key={s} team={m[s]} absent={m.absent?.[s]}
                    change={update => void save(d => {
                      const match = updateMatch(d, m.id)
                      const roster = match[s].players
                      const next = update(match.absent?.[s] ?? [])
                      ;(match.absent ??= {})[s] = next.filter(id => roster.some(p => p.id === id))
                    })} />
                ))}
              </details>
            )}
            {m && settings.lineup ? (
              <Lineup
                match={m}
                save={save}
                selected={playerId ? noteKey(side, playerId) : undefined}
                onPick={(s, id) => {
                  select(s)
                  P(id)
                  setManualName('')
                }}
              />
            ) : (
              <div className="rowhead">
                <h3>Giocatori{team ? ' · ' + team.name : ''}</h3>
                <small>{(team?.players.length ?? 0) - absent.length}/{team?.players.length ?? 0} presenti</small>
              </div>
            )}
            {team ? (
              <>
                {settings.lineup && (
                  <small>Squadra selezionata · {team.name}</small>
                )}
                {!settings.lineup && team.players.length > 0 && (
                  <div className="players">
                    {matchPlayers(team, absent).map((p) => (
                      <button
                        key={p.id}
                        disabled={absent.includes(p.id)}
                        aria-pressed={playerId === p.id}
                        onClick={() => {
                          P(p.id)
                          setManualName('')
                        }}
                        className={p.id === playerId ? 'chosen' : ''}
                      >
                        <span className="shirt">{p.number ?? '—'}</span>
                        <span>{p.name}</span>
                        {absent.includes(p.id) && <small>Assente</small>}
                        {p.id === playerId && <Check size={15} />}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  className={
                    'softbtn unknown-player' +
                    (playerId === null && !manualName.trim() ? ' chosen' : '')
                  }
                  aria-pressed={playerId === null && !manualName.trim()}
                  onClick={() => {
                    P(null)
                    setManualName('')
                  }}
                >
                  <Shirt size={16} aria-hidden="true" />
                  {unknownPlayerName}
                  {playerId === null && !manualName.trim() && (
                    <Check size={15} />
                  )}
                </button>
                <label>
                  Nome fuori rosa
                  <input
                    maxLength={100}
                    value={manualName}
                    onChange={(e) => {
                      setManualName(e.target.value)
                      P(e.target.value.trim() ? null : '')
                    }}
                  />
                </label>
              </>
            ) : (
              <div className="no-players">
                <Shirt size={19} />
                Scegli due squadre per visualizzare la rosa.
                <button className="linkbtn" onClick={setup}>
                  Configura
                </button>
              </div>
            )}
          </div>
          <div
            className={
              'confirmarea' +
              (settings.lineup && ready ? ' lineup-confirm' : '')
            }
          >
            <div className="rowhead">
              <span className="overline">Anteprima evento</span>
              <small className="offset">
                <Clock3 size={13} /> −{settings.offset} s
              </small>
            </div>
            <p>
              <time>{time(adjusted(seconds, settings.offset))}</time> {preview}
            </p>
            <button
              className="primary"
              disabled={!ready || busy}
              onClick={() => void confirmEvent()}
            >
              <Check size={18} />
              Conferma evento
            </button>
          </div>
        </section>
        <EventList m={m} save={save} notify={notify} />
      </div>
      {fix && m && (
        <Modal title="Correggi minutaggio" close={() => F(false)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault()
              try {
                const s = parseTime(stamp),
                  t = Date.now()
                if (
                  await save((d) => {
                    const x = updateMatch(d, m.id)
                    x.clock = correctClock(x.clock, s, t)
                  })
                )
                  F(false)
              } catch (err) {
                E((err as Error).message)
              }
            }}
          >
            <label>
              Tempo della diretta
              <input
                autoFocus
                value={stamp}
                onChange={(e) => T(e.target.value)}
              />
            </label>
            <p className="hint">
              Usa MM:SS o HH:MM:SS. I capitoli già registrati mantengono il loro
              minutaggio.
            </p>
            {error && <p className="error">{error}</p>}
            <button className="primary">
              <Timer size={16} />
              Salva minutaggio
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}
