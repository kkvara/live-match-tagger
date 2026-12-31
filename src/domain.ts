export const actions = [
  'Tiro',
  'Gol',
  'Espulsione',
  'Occasione',
  'Parata',
  'Altro',
] as const
export const generalTitles = [
  "Fischio d'inizio",
  'Fine primo tempo',
  'Inizio secondo tempo',
  'Fine partita',
]
export type Action = (typeof actions)[number]
export type Status = 'idle' | 'running' | 'paused' | 'stopped'
export type Clock = { status: Status; baseMs: number; since: number | null }
export type League = { id: string; name: string }
export type Player = {
  surname?: string
  id: string
  name: string
  number: number | null
}
export type Team = {
  leagueId?: string
  id: string
  name: string
  color: string
  players: Player[]
}
export type EventBase = {
  id: string
  seconds: number
  original: number
  created: number
}
export type Sport = EventBase & {
  kind: 'sport'
  action: Action
  custom: string
  teamId: string
  teamName: string
  playerId: string | null
  playerName: string
}
export type General = EventBase & { kind: 'general'; title: string }
export type Tag = Sport | General
export type Match = {
  league?: League
  absent?: Partial<Record<Side, string[]>>
  notes?: Record<string, string>
  id: string
  created: number
  home: Team
  away: Team
  clock: Clock
  started: boolean
  events: Tag[]
}
export type Settings = {
  lineup?: boolean
  offset: number
  theme: 'auto' | 'light' | 'dark'
  wake: boolean
  haptic: boolean
}
export type Data = {
  leagues?: League[]
  version: 1
  teams: Team[]
  matches: Match[]
  active: string | null
  settings: Settings
}
export const uid = () => crypto.randomUUID()
export const emptyClock = (): Clock => ({
  status: 'idle',
  baseMs: 0,
  since: null,
})
export const emptyData = (): Data => ({
  version: 1,
  teams: [],
  matches: [],
  active: null,
  settings: { offset: 15, theme: 'auto', wake: true, haptic: true },
})
export const statusText: Record<Status, string> = {
  idle: 'Non avviato',
  running: 'Live',
  paused: 'In pausa',
  stopped: 'Terminato',
}
export function elapsed(clock: Clock, now = Date.now()) {
  return (
    clock.baseMs + (clock.since === null ? 0 : Math.max(0, now - clock.since))
  )
}
export function setClock(
  clock: Clock,
  status: Status,
  now = Date.now(),
): Clock {
  if (status === 'idle') return emptyClock()
  return {
    status,
    baseMs: elapsed(clock, now),
    since: status === 'running' ? now : null,
  }
}
export function correctClock(
  clock: Clock,
  seconds: number,
  now = Date.now(),
): Clock {
  return {
    ...clock,
    baseMs: seconds * 1000,
    since: clock.status === 'running' ? now : null,
  }
}
export function time(seconds: number) {
  const s = Math.max(0, Math.floor(seconds)),
    h = Math.floor(s / 3600),
    m = Math.floor(s / 60) % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return (h ? pad(h) + ':' : '') + pad(m) + ':' + pad(s % 60)
}
export function parseTime(value: string) {
  const parts = value.trim().split(':')
  if (
    parts.length < 2 ||
    parts.length > 3 ||
    !parts.every((p, i) =>
      i === 0 ? /^\d{1,6}$/.test(p) : /^[0-5]\d$/.test(p),
    )
  )
    throw Error('Inserisci un tempo nel formato MM:SS o HH:MM:SS.')
  return parts.reduce((n, p) => n * 60 + Number(p), 0)
}
export function createMatch(
  home: Team,
  away: Team,
  now = Date.now(),
  league?: League,
): Match {
  if (home.leagueId !== league?.id || away.leagueId !== league?.id)
    throw Error('Seleziona due squadre dello stesso campionato.')
  if (home.id === away.id) throw Error('Seleziona due squadre diverse.')
  return {
    id: uid(),
    ...(league ? { league: { ...league } } : {}),
    created: now,
    home: structuredClone(home),
    away: structuredClone(away),
    clock: emptyClock(),
    started: false,
    events: [],
  }
}
export function start(m: Match, now = Date.now()) {
  if (m.clock.status === 'running') return
  if (!m.started) {
    m.events.push({
      id: openingId(m),
      kind: 'general',
      title: matchTitle(m),
      seconds: 0,
      original: 0,
      created: now,
    })
    m.started = true
  }
  m.clock = setClock(m.clock, 'running', now)
}
export const tickSeconds = (m: Match, now = Date.now()) =>
  Math.floor(elapsed(m.clock, now) / 1000)
export const adjusted = (s: number, offset: number) => Math.max(0, s - offset)
export const unknownPlayerName = 'Giocatore sconosciuto'

export function eventPlayerName(
  team: Team,
  playerId: string | null,
  manualName = '',
) {
  if (playerId === null) return manualName.trim() || unknownPlayerName
  return team.players.find((p) => p.id === playerId)?.name
}

export function sporting(
  m: Match,
  teamId: string,
  action: Action,
  playerId: string | null,
  custom: string,
  offset: number,
  now: number,
  manualName = '',
): Sport {
  const team = [m.home, m.away].find((t) => t.id === teamId),
    playerName = team && eventPlayerName(team, playerId, manualName)
  if (!team || !playerName || !actions.includes(action))
    throw Error('Seleziona squadra, azione e giocatore.')
  if (action === 'Altro' && !custom.trim())
    throw Error('Scrivi la descrizione dell’evento.')
  const original = tickSeconds(m, now)
  return {
    id: uid(),
    kind: 'sport',
    teamId,
    teamName: team.name,
    playerId,
    playerName,
    action,
    custom: action === 'Altro' ? custom.trim() : '',
    seconds: adjusted(original, offset),
    original,
    created: now,
  }
}
export const description = (e: Tag) =>
  e.kind === 'general'
    ? e.title
    : (e.action === 'Altro' ? e.custom : e.action) +
      ' ' +
      e.teamName +
      ' - ' +
      e.playerName
export const matchTitle = (m: Match) =>
  m.home.name + ' - ' + m.away.name + (m.league ? ' | ' + m.league.name : '')

const openingId = (m: Match) => 'opening:' + m.id

// Version 1 originally stored the opening chapter as a general event.
export function matchEvents(m: Match) {
  const opening =
    m.events.find((e) => e.id === openingId(m)) ??
    (m.started &&
      m.events.find(
        (e) =>
          e.kind === 'general' &&
          e.title === 'Inizio diretta' &&
          e.original === 0 &&
          e.seconds === 0,
      ))
  return m.events.filter((e) => e !== opening)
}

export function chapters(m: Match) {
  const sorted = matchEvents(m).sort((a, b) => a.seconds - b.seconds)
  const warnings: string[] = []
  const lines = sorted.map((e) => time(e.seconds) + ' ' + description(e))
  if (sorted[0]?.seconds !== 0) warnings.push('Manca un capitolo a 00:00.')
  if (lines.length < 3) warnings.push('Servono almeno tre capitoli.')
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1]?.seconds ?? 0,
      b = sorted[i].seconds
    if (a === b) warnings.push('Timestamp duplicato a ' + time(b) + '.')
    else if (b - a < 10)
      warnings.push('Meno di 10 secondi tra ' + time(a) + ' e ' + time(b) + '.')
  }
  return {
    text: matchTitle(m) + (lines.length ? '\n\n' + lines.join('\n') : ''),
    count: lines.length,
    warnings: [...new Set(warnings)],
  }
}
export function matchPlayers(team: Team, absent: string[] = []) {
  const missing = new Set(absent)
  return [...team.players].sort((a, b) =>
    Number(missing.has(a.id)) - Number(missing.has(b.id)) || byShirt(a, b),
  )
}

export function byShirt(a: Player, b: Player) {
  return (a.number ?? 1000) - (b.number ?? 1000)
}
export function savePlayer(team: Team, player: Player) {
  if (
    !player.name.trim() ||
    (player.number !== null &&
      (!Number.isInteger(player.number) ||
        player.number < 0 ||
        player.number > 999))
  )
    throw Error(
      'Inserisci un nome. Il numero facoltativo deve essere tra 0 e 999.',
    )
  if (
    player.number !== null &&
    team.players.some((p) => p.id !== player.id && p.number === player.number)
  )
    throw Error('Numero di maglia già assegnato a questa squadra.')
  const i = team.players.findIndex((p) => p.id === player.id)
  if (i === -1) team.players.push(player)
  else team.players[i] = player
  team.players.sort(byShirt)
}
export function saveTeamPlayer(d: Data, teamId: string, player: Player) {
  const team = d.teams.find((t) => t.id === teamId)
  if (!team) throw Error('Squadra non disponibile.')
  const match = d.matches.find((m) => m.id === d.active)
  if (match && match.clock.status !== 'stopped') {
    const side = [match.home, match.away].find(
      (t) => t.id === teamId && t.leagueId === team.leagueId,
    )
    if (side) {
      if (
        player.number !== null &&
        side.players.some(
          (p) => p.id !== player.id && p.number === player.number,
        )
      )
        throw Error('Numero di maglia già assegnato nella partita in corso.')
      savePlayer(side, { ...player })
    }
  }
  savePlayer(team, player)
}
export function sampleTeams(): [Team, Team] {
  const names = [
    ['Esposito', 'Russo', 'Romano', 'Rossi', 'Marino', 'De Luca'],
    ['Ferrara', 'Gallo', 'Greco', 'Conti', 'Costa', 'Bruno'],
  ]
  const make = (i: number) => ({
    id: uid(),
    name: ['Portici', 'Lifeissoccer'][i],
    color: ['#2672c8', '#ae4c36'][i],
    players: names[i].map((name, j) => ({
      id: uid(),
      name,
      number: [1, 4, 7, 8, 10, 11][j],
    })),
  })
  return [make(0), make(1)]
}

export function duplicateTeam(team: Team, leagueId?: string): Team {
  return {
    ...team,
    id: uid(),
    leagueId,
    players: team.players.map((p) => ({ ...p, id: uid() })),
  }
}

export type Side = 'home' | 'away'
export const noteKey = (side: Side, id: string) => side + ':' + id

export function saveLineup(
  d: Data,
  matchId: string,
  side: Side,
  player: Player,
  note: string,
) {
  const match = d.matches.find((m) => m.id === matchId)
  if (!match || d.active !== matchId)
    throw Error('La partita attiva è cambiata.')
  const team = match[side]
  const current = team.players.find((p) => p.id === player.id)
  const saved = d.teams.find((t) => t.id === team.id)
  savePlayer(team, player)
  // Register new players as before, without making their match number permanent.
  if (!current && saved && saved.leagueId === team.leagueId &&
      match.clock.status !== 'stopped' && !saved.players.some(p => p.id === player.id))
    savePlayer(saved, { ...player, number: null })
  const key = noteKey(side, player.id)
  if (note.trim()) (match.notes ??= {})[key] = note.trim()
  else if (match.notes) delete match.notes[key]
}

export function persistNumbers(d: Data, matchId: string, side: Side, playerId?: string) {
  const match = d.matches.find(m => m.id === matchId)
  if (!match || d.active !== matchId) throw Error('La partita attiva è cambiata.')
  const source = match[side]
  const team = d.teams.find(t => t.id === source.id && t.leagueId === source.leagueId)
  if (!team) throw Error('Squadra non disponibile in questo campionato.')
  const numbers = new Map<string, number>()
  for (const p of source.players) {
    if (p.number !== null && (playerId === undefined || playerId === p.id))
      numbers.set(p.id, p.number)
  }
  // Validate the final state so exchanges are independent of player order.
  const used = new Set<number>()
  let count = 0
  const players = team.players.map(p => {
    const next = numbers.get(p.id)
    const number = next ?? p.number
    if (number !== null) {
      if (used.has(number))
        throw Error('Numero ' + number + ' già assegnato in Squadre. Per uno scambio salva tutti i numeri insieme.')
      used.add(number)
    }
    if (next === undefined) return p
    count++
    return { ...p, number: next }
  })
  if (!count) throw Error('Nessun giocatore con numero trovato nella rosa salvata.')
  team.players = players.sort(byShirt)
  return count
}
