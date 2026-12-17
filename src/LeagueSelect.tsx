import type { League } from './domain'

export function LeagueSelect({
  leagues = [],
  value,
  choose,
  all,
  label = 'Campionato',
}: {
  leagues?: League[]
  value: string
  choose: (value: string) => void
  all?: boolean
  label?: string
}) {
  return (
    <label className="league-select">
      {label}
      <select value={value} onChange={(e) => choose(e.target.value)}>
        {all && <option value="*">Tutti i campionati</option>}
        <option value="">Senza campionato</option>
        {leagues.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
    </label>
  )
}
