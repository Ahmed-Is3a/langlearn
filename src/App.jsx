import { Routes, Route, Navigate } from 'react-router-dom'
import NavBar from './components/NavBar'
import Login from './pages/Login'
import Register from './pages/Register'
import Languages from './pages/Languages'
import Levels from './pages/Levels'
import Lessons from './pages/Lessons'
import LessonDetail from './pages/LessonDetail'
import Vocabulary from './pages/Vocabulary'
import Progress from './pages/Progress'
import { useAuth } from './context/AuthContext'
import Admin from './pages/Admin'

function Protected({ children }) {
  const { token } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  return children
}

// Admin page is intentionally public per request

export default function App() {
  return (
    <div className="min-h-screen bg-[#101822] dark:bg-background-dark text-slate-900 dark:text-white flex flex-col">
      <NavBar />
      <main style={{ padding: '1rem', maxWidth: 900, margin: '0 auto' }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Languages />} />
          <Route path="/languages/:languageId/levels" element={<Levels />} />
          <Route path="/levels/:levelId/lessons" element={<Lessons />} />
          <Route path="/lessons/:lessonId" element={<LessonDetail />} />
          <Route path="/vocabulary/:languageId" element={<Vocabulary />} />
          <Route path="/progress" element={<Protected><Progress /></Protected>} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>
    </div>
  )
}
