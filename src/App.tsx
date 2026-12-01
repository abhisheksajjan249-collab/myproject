import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useHR } from './context/HRContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Employees from './pages/Employees'
import Interns from './pages/Interns'
import Departments from './pages/Departments'
import PersonDetail from './pages/PersonDetail'
import Settings from './pages/Settings'

function RequireAuth({ children }: { children: JSX.Element }) {
  const { isAuthed } = useHR()
  const location = useLocation()
  if (!isAuthed) return <Navigate to="/login" state={{ from: location }} replace />
  return children
}

export default function App() {
  const { isAuthed } = useHR()

  return (
    <Routes>
      <Route
        path="/login"
        element={isAuthed ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Dashboard />} />
        <Route path="/employees" element={<Employees />} />
        <Route path="/interns" element={<Interns />} />
        <Route path="/departments" element={<Departments />} />
        <Route path="/people/:id" element={<PersonDetail />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
