import { Navigate, Route, Routes } from 'react-router-dom'
import { useHR } from './context/HRContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import SuperAdmin from './pages/SuperAdmin'
import Dashboard from './pages/Dashboard'
import Intelligence from './pages/Intelligence'
import Engagement from './pages/Engagement'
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

function Splash() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-slate-100">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
    </div>
  )
}

function homeFor(role?: string) {
  if (role === 'super_admin') return '/admin'
  if (role === 'employee') return '/home'
  return '/'
}

export default function App() {
  const { session, isHR, loading } = useHR()
  if (loading) return <Splash />

  const role = session?.role
  const inConsole = Boolean(session) && role !== 'super_admin'

  return (
    <Routes>
      {/* Hidden super-admin area (own login + console) */}
      <Route path="/admin" element={<SuperAdmin />} />

      <Route
        path="/login"
        element={session ? <Navigate to={homeFor(role)} replace /> : <Login />}
      />

      <Route
        element={
          inConsole ? (
            <Layout />
          ) : (
            <Navigate to={session ? '/admin' : '/login'} replace />
          )
        }
      >
        {isHR ? (
          <>
            <Route path="/" element={<Dashboard />} />
            <Route path="/intelligence" element={<Intelligence />} />
            <Route path="/engagement" element={<Engagement />} />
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

      <Route
        path="*"
        element={<Navigate to={session ? homeFor(role) : '/login'} replace />}
      />
    </Routes>
  )
}
