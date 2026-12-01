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
import Leaves from './pages/Leaves'
import TimeOff from './pages/TimeOff'
import Announcements from './pages/Announcements'
import Home from './pages/Home'

export default function App() {
  const { session, isHR } = useHR()
  const home = isHR ? '/' : '/home'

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
            <Route path="/leaves" element={<Leaves />} />
            <Route path="/announcements" element={<Announcements />} />
            <Route path="/people/:id" element={<PersonDetail />} />
            <Route path="/settings" element={<Settings />} />
          </>
        ) : (
          <>
            <Route path="/home" element={<Home />} />
            <Route path="/me" element={<MyProfile />} />
            <Route path="/timeoff" element={<TimeOff />} />
          </>
        )}
      </Route>

      <Route path="*" element={<Navigate to={home} replace />} />
    </Routes>
  )
}
