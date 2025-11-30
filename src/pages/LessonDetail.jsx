import { useEffect, useState } from 'react'
import { api } from '../api/client'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function LessonDetail() {
  const { lessonId } = useParams()
  const [lesson, setLesson] = useState(null)
  const [exercises, setExercises] = useState([])
  const [vocab, setVocab] = useState([])
  const [error, setError] = useState(null)
  const { token, user } = useAuth()
  // Exercise form state
  const [exType, setExType] = useState('fill-in')
  const [question, setQuestion] = useState('')
  const [optionsJson, setOptionsJson] = useState('')
  const [correctAnswer, setCorrectAnswer] = useState('')
  const [explanation, setExplanation] = useState('')
  // Progress state
  const [progressRow, setProgressRow] = useState(null)
  // Editing exercise
  const [editingId, setEditingId] = useState(null)
  const [editQuestion, setEditQuestion] = useState('')
  const [editCorrect, setEditCorrect] = useState('')
  const [editExplanation, setEditExplanation] = useState('')

  useEffect(() => {
    api('/lessons/' + lessonId)
      .then(data => setLesson(data))
      .catch(err => setError(err.message))
    api('/exercises')
      .then(data => setExercises(data.filter(e => String(e.lesson_id) === lessonId)))
      .catch(err => setError(err.message))
    api('/lesson-vocabulary')
      .then(data => setVocab(data.filter(v => String(v.lesson_id) === lessonId)))
      .catch(err => setError(err.message))
    api('/progress')
      .then(data => setProgressRow(data.find(r => String(r.lesson_id) === lessonId && user && String(r.user_id) === String(user.id)) || null))
      .catch(() => {})
  }, [lessonId, user])

  async function handleExerciseCreate(e) {
    e.preventDefault()
    if (!question.trim()) return
    const body = { lesson_id: Number(lessonId), type: exType, question, correct_answer: correctAnswer }
    if (optionsJson.trim()) body.options_json = optionsJson
    if (explanation.trim()) body.explanation = explanation
    try {
      const created = await api('/exercises', { method: 'POST', body, token })
      setExercises(prev => [...prev, created])
      setQuestion(''); setOptionsJson(''); setCorrectAnswer(''); setExplanation('')
    } catch (err) { setError(err.message) }
  }

  function startEditExercise(ex){
    setEditingId(ex.id)
    setEditQuestion(ex.question)
    setEditCorrect(ex.correct_answer || '')
    setEditExplanation(ex.explanation || '')
  }

  async function submitEditExercise(e){
    e.preventDefault()
    if(!editQuestion.trim()) return
    const id = editingId
    const body = { question: editQuestion, correct_answer: editCorrect, explanation: editExplanation }
    const prev = exercises
    const next = prev.map(ex => ex.id === id ? { ...ex, ...body } : ex)
    setExercises(next)
    try {
      await api(`/exercises/${id}`, { method: 'PATCH', body, token })
      setEditingId(null)
    } catch(err){ setError(err.message); setExercises(prev) }
  }

  async function deleteExercise(id){
    const prev = exercises
    setExercises(prev.filter(ex => ex.id !== id))
    try { await api(`/exercises/${id}`, { method: 'DELETE', token }) }
    catch(err){ setError(err.message); setExercises(prev) }
  }

  async function handleMarkComplete() {
    if (!user) return
    try {
      if (progressRow) {
        const updated = await api('/progress/' + progressRow.id, { method: 'PATCH', body: { completed: 1 }, token })
        setProgressRow(updated)
      } else {
        const created = await api('/progress', { method: 'POST', body: { user_id: user.id, lesson_id: Number(lessonId), completed: 1, score: 0 }, token })
        setProgressRow(created)
      }
    } catch (err) { setError(err.message) }
  }

  if (error) return <p style={{ color: 'red' }}>{error}</p>
  if (!lesson) return <p>Loading lesson...</p>

  return (
    <div>
      <h2>{lesson.title}</h2>
      {lesson.type === 'text' && lesson.text_content && <p>{lesson.text_content}</p>}
      {lesson.type === 'video' && lesson.video_url && <p><a href={lesson.video_url} target="_blank">Video</a></p>}
      <section>
        <h3>Vocabulary</h3>
        <ul>
          {vocab.map(v => (
            <li key={v.id}>{v.vocab?.word || v.word} – {v.vocab?.translation || v.translation}</li>
          ))}
        </ul>
      </section>
      <section>
        <h3>Exercises</h3>
        <ul>
          {exercises.map(ex => (
            <li key={ex.id} style={{ marginBottom: '0.5rem' }}>
              {editingId === ex.id ? (
                <form onSubmit={submitEditExercise} style={{ display: 'grid', gap: '0.25rem' }}>
                  <input value={editQuestion} onChange={e => setEditQuestion(e.target.value)} />
                  <input value={editCorrect} onChange={e => setEditCorrect(e.target.value)} placeholder="Correct answer" />
                  <textarea value={editExplanation} onChange={e => setEditExplanation(e.target.value)} placeholder="Explanation" />
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="submit">Save</button>
                    <button type="button" onClick={() => setEditingId(null)}>Cancel</button>
                  </div>
                </form>
              ) : (
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span>{ex.type}: {ex.question}</span>
                  {token && <button onClick={() => startEditExercise(ex)}>Edit</button>}
                  {token && <button onClick={() => deleteExercise(ex.id)}>Delete</button>}
                </div>
              )}
            </li>
          ))}
        </ul>
        {token && (
          <form onSubmit={handleExerciseCreate} style={{ marginTop: '1rem', display: 'grid', gap: '0.5rem' }}>
            <select value={exType} onChange={e => setExType(e.target.value)}>
              <option value="fill-in">Fill In</option>
              <option value="mcq">MCQ</option>
              <option value="true-false">True/False</option>
            </select>
            <input placeholder="Question" value={question} onChange={e => setQuestion(e.target.value)} />
            <input placeholder="Options JSON (optional)" value={optionsJson} onChange={e => setOptionsJson(e.target.value)} />
            <input placeholder="Correct answer" value={correctAnswer} onChange={e => setCorrectAnswer(e.target.value)} />
            <textarea placeholder="Explanation (optional)" value={explanation} onChange={e => setExplanation(e.target.value)} />
            <button type="submit">Add Exercise</button>
          </form>
        )}
      </section>
      {token && (
        <div style={{ marginTop: '1rem' }}>
          <button onClick={handleMarkComplete} disabled={progressRow?.completed === 1}>
            {progressRow?.completed === 1 ? 'Completed' : 'Mark Lesson Completed'}
          </button>
        </div>
      )}
    </div>
  )
}
