import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Levels() {
  const { languageId } = useParams()
  const [levels, setLevels] = useState([])
  const [error, setError] = useState(null)
  const [title, setTitle] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const { token } = useAuth()

  useEffect(() => {
    api('/levels') // could filter client-side
      .then(data => setLevels(data.filter(l => String(l.language_id) === languageId)))
      .catch(err => setError(err.message))
  }, [languageId])

  if (error) return <p style={{ color: 'red' }}>{error}</p>
  async function handleCreate(e) {
    e.preventDefault()
    if (!title.trim()) return
    try {
      const created = await api('/levels', { method: 'POST', body: { language_id: Number(languageId), title }, token })
      setLevels(prev => [...prev, created])
      setTitle('')
    } catch (err) { setError(err.message) }
  }

  function startEdit(id, t){
    setEditingId(id); setEditingTitle(t)
  }

  async function submitEdit(e){
    e.preventDefault()
    if(!editingTitle.trim()) return
    const id = editingId
    const prev = levels
    const next = prev.map(l => l.id === id ? { ...l, title: editingTitle } : l)
    setLevels(next)
    try {
      await api(`/levels/${id}`, { method: 'PATCH', body: { title: editingTitle }, token })
      setEditingId(null); setEditingTitle('')
    } catch(err){
      setError(err.message)
      setLevels(prev)
    }
  }

  async function deleteLevel(id){
    const prev = levels
    setLevels(prev.filter(l => l.id !== id))
    try {
      await api(`/levels/${id}`, { method: 'DELETE', token })
    } catch(err){
      setError(err.message)
      setLevels(prev)
    }
  }

  return (
    <div>
      <h2>Levels</h2>
      <ul>
        {levels.map(l => (
          <li key={l.id} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            {editingId === l.id ? (
              <form onSubmit={submitEdit} style={{ display: 'flex', gap: '0.5rem' }}>
                <input value={editingTitle} onChange={e => setEditingTitle(e.target.value)} />
                <button type="submit">Save</button>
                <button type="button" onClick={() => { setEditingId(null); setEditingTitle('') }}>Cancel</button>
              </form>
            ) : (
              <>
                <Link to={`/levels/${l.id}/lessons`}>{l.title}</Link>
                {token && <button onClick={() => startEdit(l.id, l.title)}>Edit</button>}
                {token && <button onClick={() => deleteLevel(l.id)}>Delete</button>}
              </>
            )}
          </li>
        ))}
      </ul>
      {token && (
        <form onSubmit={handleCreate} style={{ marginTop: '1rem' }}>
          <input placeholder="Level title (e.g. A1)" value={title} onChange={e => setTitle(e.target.value)} />
          <button type="submit">Add Level</button>
        </form>
      )}
    </div>
  )
}
