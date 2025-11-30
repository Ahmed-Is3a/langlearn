import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

const TITLES = {
  users: 'Users',
  languages: 'Languages',
  levels: 'Levels',
  lessons: 'Lessons',
  grammar: 'Grammar',
  stories: 'Stories',
  exercises: 'Exercises',
  vocabulary: 'Vocabulary',
  lesson_vocabulary: 'Lesson Vocabulary',
  user_progress: 'User Progress'
}

export default function Admin() {
  const { token } = useAuth() // not required; endpoint is public
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState(null)
  const [listData, setListData] = useState({ loading: false, error: null, rows: [], limit: 50, offset: 0, hasMore: true })
  const [posFilters, setPosFilters] = useState([])
  const [posOptions, setPosOptions] = useState([])
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [loadAll, setLoadAll] = useState(false)
  const [selectedVocabId, setSelectedVocabId] = useState(null)
  const [vocabForm, setVocabForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    api('/admin/summary')
      .then(data => { if(mounted){ setSummary(data.summary); setError(null) } })
      .catch(err => { if(mounted){ setError(err.message) } })
      .finally(() => { if(mounted){ setLoading(false) } })
    return () => { mounted = false }
  }, [])

  // Reset list when switching tabs
  useEffect(() => {
    if(!active) return
    setSelectedVocabId(null)
    setVocabForm(null)
    setPosFilters([])
    setListData({ loading: false, error: null, rows: [], limit: 50, offset: 0, hasMore: true })
  }, [active])

  // Fetch distinct POS values when vocabulary tab active
  useEffect(() => {
    if(active !== 'vocabulary') return
    let mounted = true
    fetch('/api/admin/vocabulary/pos')
      .then(r => r.json())
      .then(data => { if(mounted && data.values){ setPosOptions(data.values) } })
      .catch(()=>{})
    return () => { mounted = false }
  }, [active])

  // Debounce search input -> search value
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput.trim()), 300)
    return () => clearTimeout(t)
  }, [searchInput])

  // Fetch page for current tab
  useEffect(() => {
    if(!active) return
    let mounted = true
    setListData(prev => ({ ...prev, loading: true, error: null }))
    const { limit, offset, rows } = listData
    let query = loadAll ? 'all=1' : `limit=${limit}&offset=${offset}`
    if(active === 'vocabulary' && posFilters.length){
      query += `&pos=${encodeURIComponent(posFilters.join(','))}`
    }
    if(active === 'vocabulary' && search){
      query += `&q=${encodeURIComponent(search)}`
    }
    const url = `/admin/list/${active}?${query}`
    api(url)
      .then(data => {
        if(!mounted) return
        const page = Array.isArray(data.rows) ? data.rows : []
        const appended = loadAll ? page : (offset > 0 ? [...rows, ...page] : page)
        const hasMore = loadAll ? false : page.length === limit
        setListData(prev => ({ ...prev, rows: appended, loading: false, hasMore }))
      })
      .catch(err => { if(mounted){ setListData(prev => ({ ...prev, loading: false, error: err.message })) } })
    return () => { mounted = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, listData.offset, loadAll, posFilters, search])

  // Load a single vocabulary when selected
  useEffect(() => {
    if(active !== 'vocabulary' || !selectedVocabId) return
    let mounted = true
    setVocabForm(null)
    api(`/vocabularies/${selectedVocabId}`)
      .then(row => { if(mounted){ setVocabForm({ ...row }) } })
      .catch(err => { if(mounted){ setError(err.message) } })
    return () => { mounted = false }
  }, [active, selectedVocabId])

  if (loading) return <p>Loading admin summary…</p>
  if (error) return <p style={{ color: 'red' }}>Admin error: {String(error)}</p>

  const keys = summary ? Object.keys(summary) : []

  return (
    <div>
      <h2>Admin Dashboard</h2>
      {!summary && <p>No data.</p>}
      {summary && !active && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
          {keys.map((key) => (
            <button
              key={key}
              onClick={() => setActive(key)}
              style={{ textAlign: 'left', cursor: 'pointer', border: '1px solid #ddd', borderRadius: 6, padding: '0.75rem', background: 'white' }}
            >
              <div style={{ fontSize: 12, color: '#666' }}>{TITLES[key] || key}</div>
              <div style={{ fontSize: 22, fontWeight: 700 }}>{summary[key]}</div>
            </button>
          ))}
        </div>
      )}

      {active && !selectedVocabId && (
        <div style={{ marginTop: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
            <button onClick={() => setActive(null)}>&larr; Back</button>
            <h3 style={{ margin: 0 }}>{TITLES[active] || active}</h3>
            <label style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <input
                type="checkbox"
                checked={loadAll}
                onChange={(e) => {
                  const val = e.target.checked
                  setLoadAll(val)
                  // reset list for clean fetch in new mode
                  setListData({ loading: false, error: null, rows: [], limit: 50, offset: 0, hasMore: true })
                }}
              />
              Load all
            </label>
            {active === 'vocabulary' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxWidth: '100%' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
                  <input
                    placeholder="Search word or translation..."
                    value={searchInput}
                    onChange={e => { setSearchInput(e.target.value); setListData({ loading: false, error: null, rows: [], limit: 50, offset: 0, hasMore: true }) }}
                    style={{ padding: '0.4rem 0.55rem', border: '1px solid #ccc', borderRadius: 4, flex: '1 1 240px' }}
                  />
                  {search && (
                    <button type="button" onClick={() => { setSearchInput(''); setSearch(''); setListData({ loading: false, error: null, rows: [], limit: 50, offset: 0, hasMore: true }) }}>Clear Search</button>
                  )}
                </div>
                <div style={{ fontSize: 12, fontWeight: 600 }}>Part of Speech:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                  {posOptions.map(opt => {
                    const checked = posFilters.includes(opt)
                    return (
                      <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', background: '#fafafa', padding: '0.3rem 0.45rem', border: '1px solid #eee', borderRadius: 4 }}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            setPosFilters(prev => {
                              const exists = prev.includes(opt)
                              return exists ? prev.filter(p => p !== opt) : [...prev, opt]
                            })
                            setListData({ loading: false, error: null, rows: [], limit: 50, offset: 0, hasMore: true })
                          }}
                        />
                        {opt}
                      </label>
                    )
                  })}
                </div>
                {posFilters.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.25rem' }}>
                    {posFilters.map(f => (
                      <span key={f} style={{ display: 'inline-flex', alignItems: 'center', background: '#136dec', color: '#fff', padding: '0.25rem 0.5rem', borderRadius: '16px', fontSize: 12 }}>
                        {f}
                        <button type="button" aria-label="Remove" onClick={() => {
                          setPosFilters(prev => prev.filter(p => p !== f))
                          setListData({ loading: false, error: null, rows: [], limit: 50, offset: 0, hasMore: true })
                        }} style={{ marginLeft: 6, background: 'transparent', color: 'white', border: 'none', cursor: 'pointer', fontSize: 12 }}>×</button>
                      </span>
                    ))}
                    <button type="button" onClick={() => { setPosFilters([]); setListData({ loading: false, error: null, rows: [], limit: 50, offset: 0, hasMore: true }) }}>Clear All</button>
                  </div>
                )}
              </div>
            )}
          </div>
          {listData.loading && <p>Loading {TITLES[active] || active}…</p>}
          {listData.error && <p style={{ color: 'red' }}>{String(listData.error)}</p>}
          {!listData.loading && listData.rows && listData.rows.length === 0 && <p>No rows found.</p>}
          {!listData.loading && listData.rows && listData.rows.length > 0 && (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ borderCollapse: 'collapse', width: '100%' }}>
                <thead>
                  <tr>
                    {Object.keys(listData.rows[0]).map(col => (
                      <th key={col} style={{ textTransform: 'capitalize', textAlign: 'left', borderBottom: '1px solid #eee', padding: '0.5rem' }}>{col.replaceAll('_',' ')}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {listData.rows.map((row, idx) => (
                    <tr key={idx} style={{ cursor: active === 'vocabulary' ? 'pointer' : 'default' }} onClick={() => {
                      if(active === 'vocabulary'){ setSelectedVocabId(row.id) }
                    }}>
                      {Object.keys(listData.rows[0]).map(col => (
                        <td key={col} style={{ borderBottom: '1px solid #f5f5f5', padding: '0.5rem', fontSize: 14 }}>{String(row[col] ?? '')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!loadAll && listData.hasMore && (
                <div style={{ padding: '0.75rem 0' }}>
                  <button disabled={listData.loading} onClick={() => setListData(prev => ({ ...prev, offset: prev.offset + prev.limit }))}>
                    {listData.loading ? 'Loading…' : 'Load more'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {active === 'vocabulary' && selectedVocabId && (
        <div style={{ marginTop: '1rem', maxWidth: 700 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <button onClick={() => { setSelectedVocabId(null); setVocabForm(null) }}>&larr; Back to list</button>
            <h3 style={{ margin: 0 }}>Vocabulary #{selectedVocabId}</h3>
          </div>
          {!vocabForm && <p>Loading vocabulary…</p>}
          {vocabForm && (
            <form onSubmit={async (e) => {
              e.preventDefault()
              setSaving(true)
              try {
                const body = {
                  language_id: Number(vocabForm.language_id),
                  word: vocabForm.word,
                  translation: vocabForm.translation,
                  part_of_speech: vocabForm.part_of_speech,
                  example_sentence: vocabForm.example_sentence,
                  example_translation: vocabForm.example_translation,
                  image_url: vocabForm.image_url || undefined,
                  pronunciation: vocabForm.pronunciation,
                  explanation: vocabForm.explanation,
                  audio_url: vocabForm.audio_url || undefined,
                  difficulty: Number(vocabForm.difficulty || 1)
                }
                const updated = await api(`/vocabularies/${selectedVocabId}`, { method: 'PATCH', body })
                setVocabForm(updated)
                // update the list row in place
                setListData(prev => ({
                  ...prev,
                  rows: prev.rows.map(r => r.id === updated.id ? { ...r, word: updated.word, translation: updated.translation, part_of_speech: updated.part_of_speech, difficulty: updated.difficulty } : r)
                }))
              } catch (err){
                setError(err.message)
              } finally { setSaving(false) }
            }} style={{ display: 'grid', gap: '0.5rem' }}>
              <label>Language ID<input value={vocabForm.language_id ?? ''} onChange={e => setVocabForm(f => ({ ...f, language_id: e.target.value }))} /></label>
              <label>Word<input value={vocabForm.word ?? ''} onChange={e => setVocabForm(f => ({ ...f, word: e.target.value }))} /></label>
              <label>Translation<input value={vocabForm.translation ?? ''} onChange={e => setVocabForm(f => ({ ...f, translation: e.target.value }))} /></label>
              <label>Part of Speech<input value={vocabForm.part_of_speech ?? ''} onChange={e => setVocabForm(f => ({ ...f, part_of_speech: e.target.value }))} /></label>
              <label>Example Sentence<input value={vocabForm.example_sentence ?? ''} onChange={e => setVocabForm(f => ({ ...f, example_sentence: e.target.value }))} /></label>
              <label>Example Translation<input value={vocabForm.example_translation ?? ''} onChange={e => setVocabForm(f => ({ ...f, example_translation: e.target.value }))} /></label>
              <label>Image URL
                <input value={vocabForm.image_url ?? ''} onChange={e => setVocabForm(f => ({ ...f, image_url: e.target.value }))} />
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="file" accept="image/*" onChange={async (e) => {
                  const file = e.target.files && e.target.files[0]
                  if(!file) return
                  const fd = new FormData()
                  fd.append('image', file)
                  try {
                    const res = await fetch('/api/uploads', { method: 'POST', body: fd })
                    if(!res.ok){ throw new Error(await res.text()) }
                    const data = await res.json()
                    setVocabForm(f => ({ ...f, image_url: data.url }))
                  } catch(err){
                    alert('Upload failed: ' + String(err))
                  } finally {
                    e.target.value = ''
                  }
                }} />
                {vocabForm.image_url && (
                  <img src={vocabForm.image_url} alt="preview" style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 4, border: '1px solid #eee' }} />
                )}
              </div>
              <label>Pronunciation<input value={vocabForm.pronunciation ?? ''} onChange={e => setVocabForm(f => ({ ...f, pronunciation: e.target.value }))} /></label>
              <label>Explanation<textarea value={vocabForm.explanation ?? ''} onChange={e => setVocabForm(f => ({ ...f, explanation: e.target.value }))} /></label>
              <label>Audio URL<input value={vocabForm.audio_url ?? ''} onChange={e => setVocabForm(f => ({ ...f, audio_url: e.target.value }))} /></label>
              <label>Difficulty<input type="number" min={1} max={5} value={vocabForm.difficulty ?? 1} onChange={e => setVocabForm(f => ({ ...f, difficulty: Number(e.target.value) }))} /></label>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
                <button type="button" disabled={deleting} onClick={async () => {
                  if(!confirm('Delete this vocabulary item?')) return
                  setDeleting(true)
                  try {
                    await api(`/vocabularies/${selectedVocabId}`, { method: 'DELETE' })
                    setListData(prev => ({ ...prev, rows: prev.rows.filter(r => r.id !== selectedVocabId) }))
                    setSelectedVocabId(null)
                    setVocabForm(null)
                  } catch (err){ setError(err.message) }
                  finally { setDeleting(false) }
                }}>{deleting ? 'Deleting…' : 'Delete'}</button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
