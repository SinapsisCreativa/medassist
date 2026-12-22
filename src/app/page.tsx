'use client'

import { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { useAppStore, type AppView } from '@/lib/store'
import LoginForm from '@/components/medassist/LoginForm'
import AppLayout from '@/components/medassist/AppLayout'
import WaitingRoomDisplay from '@/components/medassist/WaitingRoomDisplay'

// Admin views
import AdminDashboard from '@/components/medassist/admin/Dashboard'
import UserManagement from '@/components/medassist/admin/UserManagement'
import VideoManagement from '@/components/medassist/admin/VideoManagement'
import ConfigPanel from '@/components/medassist/admin/ConfigPanel'

// Operator views
import OperatorDashboard from '@/components/medassist/operator/Dashboard'
import PatientManagement from '@/components/medassist/operator/PatientManagement'
import AgendaManagement from '@/components/medassist/operator/AgendaManagement'
import AppointmentManagement from '@/components/medassist/operator/AppointmentManagement'

// Doctor views
import DoctorDashboard from '@/components/medassist/doctor/Dashboard'
import DoctorAgenda from '@/components/medassist/doctor/DoctorAgenda'
import ClinicalHistoryView from '@/components/medassist/doctor/ClinicalHistoryView'
import ConsultationView from '@/components/medassist/doctor/ConsultationView'

// Nurse views
import NurseDashboard from '@/components/medassist/nurse/Dashboard'
import NurseAgenda from '@/components/medassist/nurse/NurseAgenda'

function ViewRouter({ view, role }: { view: AppView; role: string }) {
  // Doctor consultation is a special view
  if (role === 'MEDICO' && view === 'consultation') {
    return <ConsultationView />
  }

  switch (role) {
    case 'ADMIN':
      switch (view) {
        case 'users': return <UserManagement />
        case 'videos': return <VideoManagement />
        case 'config': return <ConfigPanel />
        default: return <AdminDashboard />
      }

    case 'OPERADOR':
      switch (view) {
        case 'patients': return <PatientManagement />
        case 'agenda': return <AgendaManagement />
        case 'appointments': return <AppointmentManagement />
        default: return <OperatorDashboard />
      }

    case 'MEDICO':
      switch (view) {
        case 'agenda': return <DoctorAgenda />
        case 'clinical-history': return <ClinicalHistoryView />
        default: return <DoctorDashboard />
      }

    case 'ENFERMERO':
      switch (view) {
        case 'agenda': return <NurseAgenda />
        default: return <NurseDashboard />
      }

    default:
      return <div className="p-8 text-center text-muted-foreground">Rol no reconocido</div>
  }
}

function HomeContent() {
  const user = useAppStore((s) => s.user)
  const currentView = useAppStore((s) => s.currentView)
  const searchParams = useSearchParams()

  // Waiting room data requires an authenticated session.
  const isWaitingRoom = searchParams.get('view') === 'waiting-room'

  // Not authenticated - show login form, including the waiting-room URL.
  if (!user) {
    return <LoginForm />
  }
  if (isWaitingRoom) {
    return <WaitingRoomDisplay />
  }

  // Authenticated - show layout with appropriate view
  return (
    <AppLayout>
      <ViewRouter view={currentView} role={user.role} />
    </AppLayout>
  )
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent" />
      </div>
    }>
      <HomeContent />
    </Suspense>
  )
}
