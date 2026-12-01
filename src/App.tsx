import { Navigate, Route, Routes } from 'react-router-dom'
import { useHR } from './context/HRContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Employees from './pages/Employees'
import Interns from './pages/Interns'
import Departments from './pages/Departments'
import PersonDetail from './pages/PersonDetail'
import Settings from './pages/Settings'
import MyProfile from './pages/MyProfile'

export default function App() {
  const { session, isHR } = useHR()
  const home = isHR ? '/' : '/me'

  return (
    <Routes>
      <Route
        path="/login"
        element={session ? <Navigate to={home} replace /> : <Login />}
      />

      <Route
        element={session ? <Layout /> : <Navigate to="/login" replace />}
      >
        {isHR ? (
          <>
            <Route path="/" element={<Dashboard />} />
            <Route path="/employees" element={<Employees />} />
            <Route path="/interns" element={<Interns />} />
            <Route path="/departments" element={<Departments />} />
            <Route path="/people/:id" element={<PersonDetail />} />
            <Route path="/settings" element={<Settings />} />
          </>
        ) : (
          <Route path="/me" element={<MyProfile />} />
        )}
      </Route>

      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  )
}
