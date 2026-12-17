import { describe, it, expect } from 'vitest'
import {
  sampleTeams,
  duplicateTeam,
  saveLineup,
  createMatch,
  start,
  setClock,
  correctClock,
  elapsed,
  sporting,
  time,
  parseTime,
  chapters,
  savePlayer,
  saveTeamPlayer,
  matchEvents,
  emptyData,
} from '../../src/domain'
import { validateBackup } from '../../src/backup'
const game = () => createMatch(...sampleTeams(), 100000)
it('registra un giocatore sconosciuto con rosa vuota e lo conserva nel backup', () => {
  const m = game()
  m.away.players = []
  start(m, 100000)
  const tag = sporting(m, m.away.id, 'Gol', null, '', 15, 140000)
  m.events.push(tag)
  expect(chapters(m).text).toContain(
    '00:25 Gol Lifeissoccer - Giocatore sconosciuto',
  )
  const data = emptyData()
  data.matches.push(m)
  expect(validateBackup(JSON.parse(JSON.stringify(data)))).toEqual(data)
  expect(m.away.players).toHaveLength(0)
  expect(() => sporting(m, m.away.id, 'Gol', '', '', 15, 140000)).toThrow()
})
describe('Cronometro della diretta', () => {
  it('ricostruisce tempo sospeso, pausa e ripresa dopo serializzazione', () => {
    const m = game()
    start(m, 100000)
    m.clock = setClock(m.clock, 'paused', 105500)
    expect(elapsed(m.clock, 112000)).toBe(5500)
    start(m, 120000)
    expect(elapsed(JSON.parse(JSON.stringify(m.clock)), 3720000)).toBe(3605500)
    expect(m.events).toHaveLength(1)
  })
  it('stop, reset e correzione mantengono gli eventi', () => {
    const m = game()
    start(m, 100000)
    m.clock = setClock(m.clock, 'stopped', 113000)
    expect(elapsed(m.clock, 115000)).toBe(13000)
    m.clock = setClock(m.clock, 'idle')
    expect(elapsed(m.clock)).toBe(0)
    m.clock = correctClock(m.clock, 4000)
    start(m, 200000)
    expect(elapsed(m.clock, 201000)).toBe(4001000)
    expect(m.events).toHaveLength(1)
  })
  it('formatta e verifica il tempo manuale', () => {
    expect(time(3600)).toBe('01:00:00')
    expect(parseTime('01:04:25')).toBe(3865)
    expect(parseTime('24:38')).toBe(1478)
    expect(() => parseTime('00:60')).toThrow()
  })
})
describe('Eventi, rose e backup', () => {
  it.each([
    [1478, 1463],
    [7, 0],
    [3610, 3595],
    [3620, 3605],
  ])('applica anticipo a %i s', (original, seconds) => {
    const m = game()
    start(m, 100000)
    const e = sporting(
      m,
      m.home.id,
      'Gol',
      m.home.players[3].id,
      '',
      15,
      100000 + original * 1000,
    )
    expect(e.original).toBe(original)
    expect(e.seconds).toBe(seconds)
  })
  it('conserva la rosa e il nome al momento del tag', () => {
    const [h, a] = sampleTeams(),
      m = createMatch(h, a)
    const e = sporting(m, h.id, 'Gol', h.players[3].id, '', 15, 0)
    h.players[3].name = 'Modificato'
    expect(m.home.players[3].name).toBe('Rossi')
    expect(e.playerName).toBe('Rossi')
    expect(() =>
      savePlayer(h, { id: 'new', number: 8, name: 'Altro' }),
    ).toThrow()
    expect(() => createMatch(h, h)).toThrow()
  })
  it('richiede giocatore corretto e descrizione per Altro', () => {
    const m = game()
    expect(() =>
      sporting(m, m.home.id, 'Tiro', m.away.players[0].id, '', 15, 0),
    ).toThrow()
    expect(() =>
      sporting(m, m.home.id, 'Altro', m.home.players[0].id, ' ', 15, 0),
    ).toThrow()
  })
  it('ordina i capitoli e segnala conflitti senza cambiare i dati', () => {
    const m = game()
    start(m, 100000)
    const e = sporting(
      m,
      m.home.id,
      'Gol',
      m.home.players[3].id,
      '',
      15,
      1578000,
    )
    m.events.unshift(e)
    expect(chapters(m).text).toBe(
      'Portici - Lifeissoccer\n\n24:23 Gol Portici - Rossi',
    )
    expect(m.events[0].seconds).toBe(1463)
    expect(chapters(m).warnings).toContain('Servono almeno tre capitoli.')
    const bad = [
      { ...e, seconds: 1 },
      { ...e, seconds: 1 },
      { ...e, seconds: 6 },
    ]
    expect(chapters({ ...m, events: bad }).warnings.length).toBe(3)
  })
  it('valida i riferimenti del backup prima della sostituzione', () => {
    const d = emptyData(),
      m = game()
    d.matches.push(m)
    d.active = m.id
    start(m, 100000)
    expect(validateBackup(JSON.parse(JSON.stringify(d)))).toEqual(d)
    const invalid = structuredClone(d)
    invalid.matches[0].home.players[0].number = 4
    expect(() => validateBackup(invalid)).toThrow()
    expect(() => validateBackup({ ...d, active: 'inesistente' })).toThrow()
    expect(() => validateBackup({ ...d, version: 7 })).toThrow()
  })
})

it('aggiorna solo la rosa attiva per ID e rifiuta numeri riservati dalla copia', () => {
  const d = emptyData()
  const [home, away] = sampleTeams()
  away.name = home.name
  const archived = createMatch(home, away)
  const current = createMatch(home, away)
  d.teams = [home, away]
  d.matches = [archived, current]
  d.active = current.id
  start(current, 100000)
  current.events.push(
    sporting(current, away.id, 'Gol', away.players[0].id, '', 0, 110000),
  )
  const before = structuredClone(d)
  away.players.shift()
  expect(() =>
    saveTeamPlayer(d, away.id, { id: 'new', name: 'Nuovo', number: 1 }),
  ).toThrow(/partita in corso/)
  expect(away.players.some((p) => p.id === 'new')).toBe(false)
  saveTeamPlayer(d, away.id, { id: 'new', name: 'Nuovo', number: 22 })
  expect(current.away.players.at(-1)).toEqual(away.players.at(-1))
  expect(current.home).toEqual(before.matches[1].home)
  expect(current.clock).toEqual(before.matches[1].clock)
  expect(current.events).toEqual(before.matches[1].events)
  expect(archived).toEqual(before.matches[0])
  current.clock = setClock(current.clock, 'stopped', 120000)
  saveTeamPlayer(d, away.id, { id: 'later', name: 'Altro', number: 23 })
  expect(current.away.players.some((p) => p.id === 'later')).toBe(false)
})

it('legge il vecchio capitolo iniziale e conserva il nome libero nel backup v1', () => {
  const d = emptyData()
  const m = game()
  start(m, 100000)
  m.events = []
  m.events.push({
    id: 'legacy',
    kind: 'general',
    title: 'Inizio diretta',
    seconds: 0,
    original: 0,
    created: 100000,
  })
  m.events.push(
    sporting(m, m.home.id, 'Gol', null, '', 0, 140000, '  Andrea Neri  '),
  )
  d.matches.push(m)
  const restored = validateBackup(JSON.parse(JSON.stringify(d))).matches[0]
  expect(matchEvents(restored)).toHaveLength(1)
  expect(chapters(restored).text).toBe(
    'Portici - Lifeissoccer\n\n00:40 Gol Portici - Andrea Neri',
  )
  expect(restored.events).toEqual(m.events)
})

it('ammette più maglie assenti, mantiene lo zero e valida anche la copia live', () => {
  const d = emptyData()
  const [home, away] = sampleTeams()
  const m = createMatch(home, away)
  d.teams = [home, away]
  d.matches = [m]
  d.active = m.id
  start(m, 100000)
  for (const id of ['a', 'b'])
    saveTeamPlayer(d, home.id, { id, name: id, number: null })
  expect(m.home.players.slice(-2).map((p) => p.number)).toEqual([null, null])
  expect(validateBackup(JSON.parse(JSON.stringify(d)))).toEqual(d)
  saveTeamPlayer(d, home.id, { id: 'a', name: 'a', number: 0 })
  expect(m.home.players[0].number).toBe(0)
  expect(() =>
    saveTeamPlayer(d, home.id, { id: 'b', name: 'b', number: 0 }),
  ).toThrow()
  for (const number of [undefined, '1', -1, 1000, 1.5, 0]) {
    const bad = structuredClone(d)
    Object.assign(bad.matches[0].home.players.at(-1)!, { number })
    expect(() => validateBackup(bad)).toThrow()
  }
})

it('separa campionati e note, conserva lo storico nel backup e nel titolo', () => {
  const d = emptyData()
  const league = { id: 'old', name: 'OldStyle League' }
  d.leagues = [league, { id: 'minor', name: 'Minor' }]
  const [a, b] = sampleTeams()
  a.leagueId = b.leagueId = league.id
  const copy = duplicateTeam(a, 'minor')
  expect(copy.id).not.toBe(a.id)
  expect(copy.players[0].id).not.toBe(a.players[0].id)
  expect(() => createMatch(a, copy, 0, league)).toThrow()
  d.teams = [a, b, copy]
  const m = createMatch(a, b, 0, league)
  d.active = m.id
  d.matches.push(m)
  start(m, 0)
  const p = { ...a.players[0], number: null }
  saveLineup(d, m.id, 'home', p, '🔴 Scarpe rosse')
  expect(copy.players[0].number).toBe(1)
  saveTeamPlayer(d, a.id, { ...p, number: 29 })
  expect(m.home.players.at(-1)?.number).toBe(29)
  m.events.push(sporting(m, a.id, 'Gol', p.id, '', 0, 32000))
  league.name = 'Altro'
  const restored = validateBackup(JSON.parse(JSON.stringify(d)))
  expect(restored.matches[0].notes?.['home:' + p.id]).toBe('🔴 Scarpe rosse')
  expect(chapters(restored.matches[0]).text).toBe(
    'Portici - Lifeissoccer | OldStyle League\n\n00:32 Gol Portici - Esposito',
  )
  expect(createMatch(a, b, 50000, league).notes).toBeUndefined()
  restored.matches[0].notes = { unknown: 'test' }
  expect(() => validateBackup(restored)).toThrow()
})
