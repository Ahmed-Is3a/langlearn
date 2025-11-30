import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Progress() {
  const { user } = useAuth()
  const [rows, setRows] = useState([])
  const [summary, setSummary] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!user) return
    api('/progress')
      .then(data => setRows(data))
      .catch(err => setError(err.message))
    api('/progress/summary')
      .then(data => setSummary(data))
      .catch(() => {})
  }, [user])

  if (!user) return <p>Login to view progress.</p>
  if (error) return <p style={{ color: 'red' }}>{error}</p>
  return (
    <div>
      <h2>Your Progress</h2>
      <h3>Per Lesson</h3>
      <ul>
        {rows.map(r => (
          <li key={r.id}>Lesson {r.lesson_id ?? '—'}: {r.completed ? 'Completed' : 'In Progress'} (Score: {r.score ?? '—'})</li>
        ))}
      </ul>
      <h3 style={{ marginTop: '1rem' }}>Summary (Language/Level)</h3>
      <ul>
        {summary.map(s => (
          <li key={`${s.language_id}-${s.level_id}`}>
            Lang {s.language_id ?? '—'} / Level {s.level_id ?? '—'}: {s.completed}/{s.total} completed{(s.avg_score !== null && !isNaN(s.avg_score)) ? ` (Avg Score: ${s.avg_score})` : ''}
          </li>
        ))}
      </ul>
    </div>
  )
}
