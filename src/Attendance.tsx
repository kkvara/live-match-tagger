import { byShirt, type Team } from './domain'

export function Attendance({
  team, absent = [], change,
}: {
  team: Team
  absent?: string[]
  change: (update: (ids: string[]) => string[]) => void
}) {
  if (!team.players.length) return null
  return (
    <details className="attendance">
      <summary>
        {team.name} · {team.players.length - absent.length}/{team.players.length} presenti
      </summary>
      <div className="rowhead">
        <button type="button" className="linkbtn" onClick={() => change(() => [])}>Tutti</button>
        <button type="button" className="linkbtn" onClick={() => change(() => team.players.map(p => p.id))}>Nessuno</button>
      </div>
      <div className="attendance-list">
        {[...team.players].sort(byShirt).map(p => {
          const present = !absent.includes(p.id)
          return (
            <button type="button" key={p.id} aria-pressed={present}
              onClick={() => change(ids => ids.includes(p.id)
                ? ids.filter(id => id !== p.id) : [...ids, p.id])}>
              <span className="shirt">{p.number ?? '—'}</span>
              <span>{p.name}</span>
              <small>{present ? '✓ Presente' : 'Assente'}</small>
            </button>
          )
        })}
      </div>
    </details>
  )
}
