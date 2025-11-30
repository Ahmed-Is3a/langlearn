import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function NavBar() {
  const { token, logout, user } = useAuth()
  return (
    <nav className="flex gap-4 p-3 bg-[#101822]">
      <Link to="/">Languages</Link>
      {token && <Link to="/progress">Progress</Link>}
      <Link to="/admin">Admin</Link>
      {token && user && <span style={{ marginLeft: 'auto' }}>Hi, {user.username}</span>}
      {!token && <Link to="/login">Login</Link>}
      {!token && <Link to="/register">Register</Link>}
      {token && <button onClick={logout}>Logout</button>}
    </nav>
  )
}
