import { describe, it, expect } from 'vitest'
import {
  sampleTeams,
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
  expect(chapters(m.events).text).toContain(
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
    expect(chapters(m.events).text).toBe(
      '00:00 Inizio diretta\n24:23 Gol Portici - Rossi',
    )
    expect(m.events[0].seconds).toBe(1463)
    expect(chapters(m.events).warnings).toContain(
      'Servono almeno tre capitoli.',
    )
    const bad = [
      { ...e, seconds: 1 },
      { ...e, seconds: 1 },
      { ...e, seconds: 6 },
    ]
    expect(chapters(bad).warnings.length).toBe(3)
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
