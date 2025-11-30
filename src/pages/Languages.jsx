import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Languages() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const { token } = useAuth()

  useEffect(() => {
    api('/languages')
      .then(data => setItems(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p>Loading languages...</p>
  if (error) return <p style={{ color: 'red' }}>{error}</p>

  async function handleCreate(e) {
    e.preventDefault()
    if (!newName.trim()) return
    try {
      const created = await api('/languages', { method: 'POST', body: { name: newName }, token })
      setItems(prev => [...prev, created])
      setNewName('')
    } catch (err) {
      setError(err.message)
    }
  }

  function startEdit(id, currentName){
    setEditingId(id)
    setEditingName(currentName)
  }

  async function submitEdit(e){
    e.preventDefault()
    if(!editingName.trim()) return
    const id = editingId
    const prev = items
    const next = prev.map(l => l.id === id ? { ...l, name: editingName } : l)
    setItems(next) // optimistic
    try {
      await api(`/languages/${id}`, { method: 'PATCH', body: { name: editingName }, token })
      setEditingId(null); setEditingName('')
    } catch(err){
      setError(err.message)
      setItems(prev) // revert
    }
  }

  async function deleteLanguage(id){
    const prev = items
    setItems(prev.filter(l => l.id !== id))
    try {
      await api(`/languages/${id}`, { method: 'DELETE', token })
    } catch(err){
      setError(err.message)
      setItems(prev) // revert
    }
  }

  return (
    <div>
      <h2>Languages</h2>
      <ul>
        {items.map(l => (
          <li key={l.id} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            {editingId === l.id ? (
              <form onSubmit={submitEdit} style={{ display: 'flex', gap: '0.5rem' }}>
                <input value={editingName} onChange={e => setEditingName(e.target.value)} />
                <button type="submit">Save</button>
                <button type="button" onClick={() => { setEditingId(null); setEditingName('') }}>Cancel</button>
              </form>
            ) : (
              <>
                <Link to={`/languages/${l.id}/levels`}>{l.name}</Link>
                {token && <button onClick={() => startEdit(l.id, l.name)}>Edit</button>}
                {token && <button onClick={() => deleteLanguage(l.id)}>Delete</button>}
              </>
            )}
          </li>
        ))}
      </ul>
      {token && (
        <form onSubmit={handleCreate} style={{ marginTop: '1rem' }}>
          <input placeholder="New language" value={newName} onChange={e => setNewName(e.target.value)} />
          <button type="submit">Add</button>
        </form>
      )}
    </div>
  )
}
