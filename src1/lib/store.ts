import { create } from 'zustand'

export type UserRole = 'ADMIN' | 'OPERADOR' | 'MEDICO' | 'ENFERMERO'

export interface AuthUser {
  id: string
  email: string
  name: string
  lastName: string
  role: UserRole
  doctorId?: string | null
  nurseId?: string | null
  specialty?: string | null
  officeNumber?: string | null
}

export type AdminView = 'dashboard' | 'users' | 'videos' | 'config'
export type OperatorView = 'dashboard' | 'patients' | 'agenda' | 'appointments'
export type DoctorView = 'dashboard' | 'agenda' | 'clinical-history' | 'consultation'
export type NurseView = 'dashboard' | 'agenda'

export type AppView = AdminView | OperatorView | DoctorView | NurseView | 'waiting-room'

interface AppState {
  user: AuthUser | null
  currentView: AppView
  isLoading: boolean
  showWaitingRoom: boolean
  
  setUser: (user: AuthUser | null) => void
  setCurrentView: (view: AppView) => void
  setIsLoading: (loading: boolean) => void
  setShowWaitingRoom: (show: boolean) => void
  logout: () => void
}

export const useAppStore = create<AppState>((set) => ({
  user: null,
  currentView: 'dashboard',
  isLoading: false,
  showWaitingRoom: false,
  
  setUser: (user) => set({ user }),
  setCurrentView: (currentView) => set({ currentView }),
  setIsLoading: (isLoading) => set({ isLoading }),
  setShowWaitingRoom: (showWaitingRoom) => set({ showWaitingRoom }),
  logout: () => set({ user: null, currentView: 'dashboard', showWaitingRoom: false }),
}))
