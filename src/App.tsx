import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, Link } from 'react-router-dom'
import { PageSkeleton } from './components/ui'
import { ErrorBoundary } from './components/ErrorBoundary'
import { useApp } from './lib/store'
import { simulateBuild, isBuilding } from './lib/build'
import type { Role } from './lib/types'
const Layout = lazy(() => import('./components/Layout').then(m => ({ default: m.Layout })))
const Landing = lazy(() => import('./pages/public/Landing'))
const Login = lazy(() => import('./pages/public/Login'))
const StudentDashboard = lazy(() => import('./pages/student/Dashboard'))
const Deployments = lazy(() => import('./pages/student/Deployments'))
const DeployWizard = lazy(() => import('./pages/student/DeployWizard'))
const DeploymentDetail = lazy(() => import('./pages/student/DeploymentDetail'))
const Assignments = lazy(() => import('./pages/student/Assignments'))
const Portfolio = lazy(() => import('./pages/student/Portfolio'))
const Skills = lazy(() => import('./pages/student/Skills'))
const Career = lazy(() => import('./pages/student/Career'))
const InstructorDashboard = lazy(() => import('./pages/instructor/Dashboard'))
const Courses = lazy(() => import('./pages/instructor/Courses'))
const ManageAssignments = lazy(() => import('./pages/instructor/ManageAssignments'))
const Assessment = lazy(() => import('./pages/instructor/Assessment'))
const Import = lazy(() => import('./pages/instructor/Import'))
const System = lazy(() => import('./pages/admin/System'))
const Users = lazy(() => import('./pages/admin/Users'))
const Infra = lazy(() => import('./pages/admin/Infra'))
const Data = lazy(() => import('./pages/admin/Data'))
const Research = lazy(() => import('./pages/admin/Research'))
const CompanyDashboard = lazy(() => import('./pages/company/Company').then(m => ({ default: m.CompanyDashboard })))
const Talent = lazy(() => import('./pages/company/Company').then(m => ({ default: m.Talent })))
const Candidate = lazy(() => import('./pages/company/Company').then(m => ({ default: m.Candidate })))
const Settings = lazy(() => import('./pages/shared/Settings'))
const Notifications = lazy(() => import('./pages/shared/Notifications'))

function Guard({ roles, children }: { roles: Role[]; children: React.ReactElement }) {
  const { role, tr } = useApp()
  if (!role) return <Navigate to="/login" replace />
  if (!roles.includes(role)) return (
    <div className="mx-auto max-w-md py-20 text-center"><h1 className="h1">{tr('ไม่มีสิทธิ์เข้าถึงหน้านี้ (จำลอง)', 'No access to this page (simulated)')}</h1><p className="muted mt-2">{tr('บทบาทปัจจุบันไม่มีสิทธิ์ — การควบคุมสิทธิ์นี้เป็นการจำลองฝั่ง Client', 'Your current role cannot view this page — simulated client-side permission.')}</p><Link to="/app" className="btn-primary mt-4">{tr('กลับหน้าหลัก', 'Back home')}</Link></div>
  )
  return children
}

function Home() {
  const { role } = useApp()
  if (role === 'student') return <StudentDashboard />
  if (role === 'instructor') return <InstructorDashboard />
  if (role === 'company') return <CompanyDashboard />
  return <System />
}

export default function App() {
  const { db, update, role } = useApp()
  useEffect(() => {
    db.deployments.filter(d => ['queued', 'building'].includes(d.status) && !isBuilding(d.id)).forEach(d => simulateBuild({ update, depId: d.id, getDep: () => d, speed: 1.5 }))
  }, []) // eslint-disable-line
  return (
    <ErrorBoundary>
    <Suspense fallback={<div className="mx-auto max-w-5xl p-6"><PageSkeleton /></div>}>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/app" element={role ? <Layout /> : <Navigate to="/login" replace />}>
        <Route index element={<Home />} />
        <Route path="deployments" element={<Guard roles={['student']}><Deployments /></Guard>} />
        <Route path="deployments/new" element={<Guard roles={['student']}><DeployWizard /></Guard>} />
        <Route path="deployments/:id" element={<Guard roles={['student']}><DeploymentDetail /></Guard>} />
        <Route path="assignments" element={<Guard roles={['student']}><Assignments /></Guard>} />
        <Route path="portfolio" element={<Guard roles={['student']}><Portfolio /></Guard>} />
        <Route path="skills" element={<Guard roles={['student']}><Skills /></Guard>} />
        <Route path="career" element={<Guard roles={['student']}><Career /></Guard>} />
        <Route path="courses" element={<Guard roles={['instructor']}><Courses /></Guard>} />
        <Route path="manage-assignments" element={<Guard roles={['instructor']}><ManageAssignments /></Guard>} />
        <Route path="assessment" element={<Guard roles={['instructor']}><Assessment /></Guard>} />
        <Route path="import" element={<Guard roles={['instructor']}><Import /></Guard>} />
        <Route path="system" element={<Guard roles={['admin']}><System /></Guard>} />
        <Route path="users" element={<Guard roles={['admin']}><Users /></Guard>} />
        <Route path="infra" element={<Guard roles={['admin']}><Infra /></Guard>} />
        <Route path="data" element={<Guard roles={['admin']}><Data /></Guard>} />
        <Route path="research" element={<Guard roles={['admin']}><Research /></Guard>} />
        <Route path="talent" element={<Guard roles={['company']}><Talent /></Guard>} />
        <Route path="talent/:id" element={<Guard roles={['company']}><Candidate /></Guard>} />
        <Route path="settings" element={<Settings />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}
