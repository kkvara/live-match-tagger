import { it, expect } from 'vitest'
import { sampleTeams, createMatch, emptyData, sporting, start } from '../../src/domain'
import { validateBackup } from '../../src/backup'

it('conserva gli eventi e verifica gli assenti della squadra corretta', () => {
  const m = createMatch(...sampleTeams())
  const id = m.home.players[0].id
  start(m, 100000)
  m.events.push(sporting(m, m.home.id, 'Gol', id, '', 0, 120000))
  const data = {...emptyData(), matches: [m]}
  expect(validateBackup(data)).toEqual(data)
  m.absent = {home:[id]}
  expect(validateBackup(JSON.parse(JSON.stringify(data)))).toEqual(data)
  m.absent = {away:[id]}
  expect(() => validateBackup(data)).toThrow()
})
