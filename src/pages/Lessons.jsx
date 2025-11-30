import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Lessons() {
  const { levelId } = useParams()
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)
  const [title, setTitle] = useState('')
  const [type, setType] = useState('text')
  const [textContent, setTextContent] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [editingType, setEditingType] = useState('text')
  const [editingText, setEditingText] = useState('')
  const [editingVideo, setEditingVideo] = useState('')
  const { token } = useAuth()

  useEffect(() => {
    api('/lessons')
      .then(data => setItems(data.filter(ls => String(ls.level_id) === levelId)))
      .catch(err => setError(err.message))
  }, [levelId])

  if (error) return <p style={{ color: 'red' }}>{error}</p>
  async function handleCreate(e) {
    e.preventDefault()
    if (!title.trim()) return
    const body = { level_id: Number(levelId), title, type }
    if (type === 'text' && textContent) body.text_content = textContent
    if (type === 'video' && videoUrl) body.video_url = videoUrl
    try {
      const created = await api('/lessons', { method: 'POST', body, token })
      setItems(prev => [...prev, created])
      setTitle(''); setTextContent(''); setVideoUrl('')
    } catch (err) { setError(err.message) }
  }

  function startEdit(lesson){
    setEditingId(lesson.id)
    setEditingTitle(lesson.title)
    setEditingType(lesson.type)
    setEditingText(lesson.text_content || '')
    setEditingVideo(lesson.video_url || '')
  }

  async function submitEdit(e){
    e.preventDefault()
    if(!editingTitle.trim()) return
    const id = editingId
    const body = { title: editingTitle, type: editingType }
    if(editingType === 'text') body.text_content = editingText
    if(editingType === 'video') body.video_url = editingVideo
    const prev = items
    const next = prev.map(l => l.id === id ? { ...l, ...body } : l)
    setItems(next)
    try {
      await api(`/lessons/${id}`, { method: 'PATCH', body, token })
      setEditingId(null)
    } catch(err){
      setError(err.message)
      setItems(prev)
    }
  }

  async function deleteLesson(id){
    const prev = items
    setItems(prev.filter(l => l.id !== id))
    try { await api(`/lessons/${id}`, { method: 'DELETE', token }) }
    catch(err){ setError(err.message); setItems(prev) }
  }

  return (
    <div>
      <h2>Lessons</h2>
      <ul>
        {items.map(l => (
          <li key={l.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginBottom: '0.5rem' }}>
            {editingId === l.id ? (
              <form onSubmit={submitEdit} style={{ display: 'grid', gap: '0.5rem' }}>
                <input value={editingTitle} onChange={e => setEditingTitle(e.target.value)} />
                <select value={editingType} onChange={e => setEditingType(e.target.value)}>
                  <option value="text">Text</option>
                  <option value="video">Video</option>
                </select>
                {editingType === 'text' && <textarea value={editingText} onChange={e => setEditingText(e.target.value)} />}
                {editingType === 'video' && <input value={editingVideo} onChange={e => setEditingVideo(e.target.value)} placeholder="Video URL" />}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit">Save</button>
                  <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              </form>
            ) : (
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <Link to={`/lessons/${l.id}`}>{l.title}</Link>
                {token && <button onClick={() => startEdit(l)}>Edit</button>}
                {token && <button onClick={() => deleteLesson(l.id)}>Delete</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      {token && (
        <form onSubmit={handleCreate} style={{ marginTop: '1rem', display: 'grid', gap: '0.5rem' }}>
          <input placeholder="Lesson title" value={title} onChange={e => setTitle(e.target.value)} />
          <select value={type} onChange={e => setType(e.target.value)}>
            <option value="text">Text</option>
            <option value="video">Video</option>
          </select>
          {type === 'text' && <textarea placeholder="Text content" value={textContent} onChange={e => setTextContent(e.target.value)} />}
          {type === 'video' && <input placeholder="Video URL" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} />}
          <button type="submit">Add Lesson</button>
        </form>
      )}
    </div>
  )
}
