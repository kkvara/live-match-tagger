import { expect, it } from 'vitest'
import { createMatch, emptyData, persistNumbers, sampleTeams, saveLineup } from '../../src/domain'

function setup() {
  const d = emptyData()
  const [a, b] = sampleTeams()
  d.teams = [a, b]
  const m = createMatch(a, b)
  d.matches = [m]
  d.active = m.id
  return { d, m, a, b }
}

it('salva solo il numero scelto, incluso lo zero', () => {
  const { d, m, a } = setup()
  const [p, q] = a.players
  saveLineup(d, m.id, 'home', { ...p, name: 'Alias', number: 0 }, 'Felpa blu')
  saveLineup(d, m.id, 'home', { ...q, number: 55 }, '')
  expect(a.players[0].number).toBe(1)
  persistNumbers(d, m.id, 'home', p.id)
  expect(a.players[0]).toEqual({ ...p, number: 0 })
  expect(a.players[1]).toEqual(q)
  expect(m.notes?.['home:' + p.id]).toBe('Felpa blu')
})

it('gestisce scambi in blocco, ignora i vuoti e lascia intatti gli avversari', () => {
  const { d, m, a, b } = setup()
  const before = structuredClone(d.teams)
  const [p, q, r] = m.home.players
  p.number = 4
  q.number = 1
  r.number = null
  m.away.players[0].number = 33
  expect(() => persistNumbers(d, m.id, 'home', p.id)).toThrow()
  expect(d.teams).toEqual(before)
  persistNumbers(d, m.id, 'home')
  expect(a.players.slice(0, 3)).toEqual([q, p, before[0].players[2]])
  expect(b).toEqual(before[1])
})
