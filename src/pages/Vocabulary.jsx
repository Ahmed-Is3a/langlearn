import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Vocabulary() {
  const { languageId } = useParams()
  const [items, setItems] = useState([])
  const [error, setError] = useState(null)
  const { token } = useAuth()
  const [word, setWord] = useState('')
  const [translation, setTranslation] = useState('')
  const [pos, setPos] = useState('')
  const [example, setExample] = useState('')
  const [exampleTrans, setExampleTrans] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editWord, setEditWord] = useState('')
  const [editTranslation, setEditTranslation] = useState('')
  const [editPos, setEditPos] = useState('')
  const [editExample, setEditExample] = useState('')
  const [editExampleTrans, setEditExampleTrans] = useState('')
  const [search, setSearch] = useState('')
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('vocab_favorites')||'[]') } catch { return [] }
  })
  const [expanded, setExpanded] = useState({}) // id -> bool
  const [category, setCategory] = useState('All') // All | Favorites | Nouns | Verbs | Adjectives | Interjection

  useEffect(() => {
    api('/vocabularies')
      .then(data => setItems(data.filter(v => String(v.language_id) === languageId)))
      .catch(err => setError(err.message))
  }, [languageId])

  useEffect(() => {
    localStorage.setItem('vocab_favorites', JSON.stringify(favorites))
  }, [favorites])

  if (error) return <p style={{ color: 'red' }}>{error}</p>
  async function handleCreate(e) {
    e.preventDefault()
    if (!word.trim() || !translation.trim()) return
    try {
      const created = await api('/vocabularies', { method: 'POST', body: { language_id: Number(languageId), word, translation, part_of_speech: pos, example_sentence: example, example_translation: exampleTrans }, token })
      setItems(prev => [...prev, created])
      setWord(''); setTranslation(''); setPos(''); setExample(''); setExampleTrans('')
    } catch (err) { setError(err.message) }
  }

  function startEdit(v){
    setEditingId(v.id)
    setEditWord(v.word)
    setEditTranslation(v.translation)
    setEditPos(v.part_of_speech || '')
    setEditExample(v.example_sentence || '')
    setEditExampleTrans(v.example_translation || '')
  }

  async function submitEdit(e){
    e.preventDefault()
    if(!editWord.trim() || !editTranslation.trim()) return
    const id = editingId
    const body = { word: editWord, translation: editTranslation, part_of_speech: editPos, example_sentence: editExample, example_translation: editExampleTrans }
    const prev = items
    const next = prev.map(v => v.id === id ? { ...v, ...body } : v)
    setItems(next)
    try {
      await api(`/vocabularies/${id}`, { method: 'PATCH', body, token })
      setEditingId(null)
    } catch(err){
      setError(err.message)
      setItems(prev)
    }
  }

  async function deleteVocab(id){
    const prev = items
    setItems(prev.filter(v => v.id !== id))
    try { await api(`/vocabularies/${id}`, { method: 'DELETE', token }) }
    catch(err){ setError(err.message); setItems(prev) }
  }

  function toggleFavorite(id){
    setFavorites(prev => prev.includes(id) ? prev.filter(x => x!==id) : [...prev, id])
  }

  function matchesCategory(v){
    if(category === 'All') return true
    if(category === 'Favorites') return favorites.includes(v.id)
    return (v.part_of_speech||'').toLowerCase() === category.toLowerCase().replace(/s$/,'') // crude plural singular match
  }

  const filtered = items.filter(v => {
    const text = `${v.word} ${v.translation} ${(v.part_of_speech||'')} ${(v.example_sentence||'')} ${(v.example_translation||'')}`.toLowerCase()
    const searchOk = !search.trim() || text.includes(search.trim().toLowerCase())
    return searchOk && matchesCategory(v)
  })

  const categories = ['All','Favorites','Nouns','Verbs','Adjectives','Interjection']

  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col dark:bg-background-dark">
      <header className="sticky top-0 z-10 w-full bg-background-light dark:bg-background-dark pt-4">
        <div className="flex items-center px-4 pb-2">
          <h1 className="text-slate-900 dark:text-white text-xl font-bold leading-tight tracking-[-0.015em] flex-1">Vocabulary</h1>
        </div>
        <div className="px-4 py-3">
          <label className="flex flex-col w-full">
            <div className="flex items-stretch rounded-xl bg-white dark:bg-slate-800 shadow-sm">
              <div className="text-slate-500 dark:text-slate-400 flex items-center justify-center pl-4">
                <span className="material-symbols-outlined">search</span>
              </div>
              <input
                className="form-input flex w-full rounded-xl text-slate-900 dark:text-white focus:outline-0 focus:ring-0 border-none bg-transparent px-2 text-base"
                placeholder="Search for a word..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </label>
        </div>
        <div className="flex gap-3 px-4 pb-4 overflow-x-auto">
          {categories.map(c => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`flex h-9 shrink-0 items-center justify-center gap-x-2 rounded-lg px-4 text-sm font-medium ${category===c ? 'bg-primary text-white' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}
            >{c}</button>
          ))}
        </div>
      </header>
      <main className="bg-[#101822] flex-1 px-4 pb-24 space-y-3">
        {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center text-center py-16 px-4">
            <div className="flex items-center justify-center w-20 h-20 rounded-full bg-slate-200 dark:bg-slate-800 mb-6">
              <span className="material-symbols-outlined text-4xl text-slate-500 dark:text-slate-400">search_off</span>
            </div>
            <h3 className="text-slate-900 dark:text-white text-lg font-semibold mb-2">No words found</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xs">Try searching for another word or add a new one yourself!</p>
          </div>
        )}
        {filtered.map(v => {
          const isFav = favorites.includes(v.id)
          const isExpanded = expanded[v.id]
          const displayPos = v.part_of_speech || ''
          return (
            <div key={v.id} className={`dark:bg-slate-800 rounded-xl shadow-sm overflow-hidden ${isExpanded ? 'flex flex-col' : ''}`}>
              <div className="flex w-full items-start gap-4 p-4">
                <div className="flex flex-1 flex-col justify-center">
                  <div className="flex items-baseline gap-2">
                    <p className="text-slate-900 dark:text-white text-lg font-bold leading-normal">{v.word}</p>
                    <p className="text-slate-500 dark:text-slate-400 text-sm italic">{displayPos}</p>
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 text-sm leading-normal">{v.translation}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button aria-label="Play pronunciation" className="shrink-0 text-primary flex w-9 h-9 items-center justify-center rounded-full bg-primary/20">
                    <span className="material-symbols-outlined text-base">volume_up</span>
                  </button>
                  <button
                    aria-label={isExpanded ? 'Collapse details' : 'Expand details'}
                    onClick={() => setExpanded(prev => ({ ...prev, [v.id]: !isExpanded }))}
                    className="shrink-0 text-slate-500 dark:text-slate-400 flex w-9 h-9 items-center justify-center">
                    <span className="material-symbols-outlined">{isExpanded ? 'expand_less' : 'expand_more'}</span>
                  </button>
                  <button
                    aria-label={isFav ? 'Remove favorite' : 'Add favorite'}
                    onClick={() => toggleFavorite(v.id)}
                    className={`shrink-0 flex w-9 h-9 items-center justify-center rounded-full ${isFav ? 'text-accent' : 'text-slate-400'}`}
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{ fontVariationSettings: `'FILL' ${isFav ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 24` }}
                    >
                      star
                    </span>
                  </button>
                </div>
              </div>
              {isExpanded && (
                <div className="flex flex-col gap-4 border-t border-slate-200 dark:border-slate-700 p-4">
                  {v.example_sentence && <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">{v.example_sentence}</p>}
                  {v.example_translation && <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed italic">{v.example_translation}</p>}
                  {token && (
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={() => startEdit(v)} className="text-xs px-3 py-1 rounded bg-primary text-white">Edit</button>
                      <button onClick={() => deleteVocab(v.id)} className="text-xs px-3 py-1 rounded bg-red-500 text-white">Delete</button>
                    </div>
                  )}
                  {editingId === v.id && (
                    <form onSubmit={submitEdit} className="grid gap-2 mt-2">
                      <input className="form-input" value={editWord} onChange={e => setEditWord(e.target.value)} />
                      <input className="form-input" value={editTranslation} onChange={e => setEditTranslation(e.target.value)} />
                      <input className="form-input" value={editPos} onChange={e => setEditPos(e.target.value)} placeholder="Part of speech" />
                      <input className="form-input" value={editExample} onChange={e => setEditExample(e.target.value)} placeholder="Example" />
                      <input className="form-input" value={editExampleTrans} onChange={e => setEditExampleTrans(e.target.value)} placeholder="Example translation" />
                      <div className="flex gap-2">
                        <button type="submit" className="px-3 py-1 rounded bg-primary text-white text-sm">Save</button>
                        <button type="button" onClick={() => setEditingId(null)} className="px-3 py-1 rounded bg-slate-300 dark:bg-slate-700 text-sm">Cancel</button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </main>
      {token && (
        <div className="fixed bottom-6 right-6">
          <details className="group">
            <summary>
              <button aria-label="Add new word" className="flex items-center justify-center w-14 h-14 rounded-full bg-accent text-white shadow-lg">
                <span className="material-symbols-outlined text-3xl">add</span>
              </button>
            </summary>
            <form onSubmit={handleCreate} className="mt-4 w-64 bg-white dark:bg-slate-800 rounded-xl shadow p-4 flex flex-col gap-3">
              <input className="form-input" placeholder="Word" value={word} onChange={e => setWord(e.target.value)} />
              <input className="form-input" placeholder="Translation" value={translation} onChange={e => setTranslation(e.target.value)} />
              <input className="form-input" placeholder="Part of speech" value={pos} onChange={e => setPos(e.target.value)} />
              <input className="form-input" placeholder="Example sentence" value={example} onChange={e => setExample(e.target.value)} />
              <input className="form-input" placeholder="Example translation" value={exampleTrans} onChange={e => setExampleTrans(e.target.value)} />
              <button type="submit" className="px-3 py-2 rounded bg-primary text-white text-sm">Add Vocabulary</button>
            </form>
          </details>
        </div>
      )}
    </div>
  )
}
