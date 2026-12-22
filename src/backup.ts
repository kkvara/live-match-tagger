import { actions, type Data } from './domain'
type Obj = Record<string, unknown>
const obj = (v: unknown): v is Obj =>
  v !== null && typeof v === 'object' && !Array.isArray(v)
const str = (v: unknown): v is string =>
  typeof v === 'string' && v.trim().length > 0 && !/[\r\n\u0000]/.test(v)
const nat = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v) && v >= 0
const list = (v: unknown, test: (value: unknown) => boolean): v is Obj[] =>
  Array.isArray(v) &&
  v.every(test) &&
  new Set(v.map((x) => x.id)).size === v.length
const player = (p: unknown) =>
  obj(p) &&
  (p.surname === undefined || str(p.surname)) &&
  str(p.id) &&
  str(p.name) &&
  (p.number === null || (nat(p.number) && p.number <= 999))
function uniqueShirts(players: Obj[]) {
  const numbers = players.map((p) => p.number).filter((n) => n !== null)
  return new Set(numbers).size === numbers.length
}
function team(t: unknown): t is Obj {
  return (
    obj(t) &&
    str(t.id) &&
    (t.leagueId === undefined || str(t.leagueId)) &&
    str(t.name) &&
    typeof t.color === 'string' &&
    /^#[0-9a-f]{6}$/i.test(t.color) &&
    list(t.players, player) &&
    uniqueShirts(t.players)
  )
}
function league(l: unknown): l is Obj {
  return obj(l) && str(l.id) && str(l.name)
}
function match(m: unknown) {
  if (
    !obj(m) ||
    !str(m.id) ||
    !nat(m.created) ||
    typeof m.started !== 'boolean' ||
    !team(m.home) ||
    !team(m.away) ||
    m.home.id === m.away.id ||
    !obj(m.clock)
  )
    return false
  if (m.league !== undefined && !league(m.league)) return false
  if (m.home.leagueId !== m.league?.id || m.away.leagueId !== m.league?.id)
    return false
  if (m.absent !== undefined) {
    if (!obj(m.absent)) return false
    for (const [side, ids] of Object.entries(m.absent)) {
      if (side !== 'home' && side !== 'away') return false
      const roster = new Set(((m[side] as Obj).players as Obj[]).map(p => p.id))
      if (!Array.isArray(ids) || new Set(ids).size !== ids.length ||
          ids.some(id => !roster.has(id))) return false
    }
  }
  if (m.notes !== undefined) {
    const keys = new Set(
      ['home', 'away'].flatMap((side) =>
        ((m[side] as Obj).players as Obj[]).map((p) => side + ':' + p.id),
      ),
    )
    if (
      !obj(m.notes) ||
      Object.entries(m.notes).some(([k, v]) => !keys.has(k) || !str(v))
    )
      return false
  }
  const c = m.clock,
    teams = [m.home, m.away]
  if (
    !nat(c.baseMs) ||
    !['running', 'paused', 'stopped', 'idle'].includes(String(c.status)) ||
    (c.status === 'running' ? !nat(c.since) : c.since !== null)
  )
    return false
  return list(m.events, (e) => {
    if (
      !obj(e) ||
      !str(e.id) ||
      !nat(e.seconds) ||
      !nat(e.original) ||
      !nat(e.created)
    )
      return false
    if (e.kind === 'general') return str(e.title)
    const t = teams.find((x) => x.id === e.teamId),
      p = (t?.players as Obj[] | undefined)?.find((x) => x.id === e.playerId)
    return (
      e.kind === 'sport' &&
      actions.some((a) => a === e.action) &&
      !!t &&
      (e.playerId === null || !!p) &&
      str(e.playerName) &&
      str(e.teamName) &&
      typeof e.custom === 'string' &&
      (e.action !== 'Altro' || str(e.custom))
    )
  })
}
export function validateBackup(v: unknown): Data {
  if (
    !obj(v) ||
    v.version !== 1 ||
    (v.leagues !== undefined && !list(v.leagues, league)) ||
    !list(v.teams, team) ||
    !v.teams.every(
      (t) =>
        t.leagueId === undefined ||
        (v.leagues as Obj[] | undefined)?.some((l) => l.id === t.leagueId),
    ) ||
    !list(v.matches, match) ||
    !(v.active === null || v.matches.some((m) => m.id === v.active))
  )
    throw Error(
      'Backup non valido: controlla versione, rose, partite ed eventi.',
    )
  const s = v.settings
  if (
    !obj(s) ||
    (s.lineup !== undefined && typeof s.lineup !== 'boolean') ||
    !nat(s.offset) ||
    s.offset > 3600 ||
    !['auto', 'light', 'dark'].includes(String(s.theme)) ||
    typeof s.wake !== 'boolean' ||
    typeof s.haptic !== 'boolean'
  )
    throw Error('Il backup contiene impostazioni non valide.')
  return v as unknown as Data
}
