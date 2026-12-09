'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'
import {
  Stethoscope,
  LayoutDashboard,
  Users,
  Video,
  Settings,
  HeartPulse,
  CalendarDays,
  ClipboardList,
  FileText,
  LogOut,
  Menu,
  ChevronLeft,
  Monitor,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useAppStore, type AppView, type UserRole } from '@/lib/store'

/* ------------------------------------------------------------------ */
/*  Navigation config per role                                        */
/* ------------------------------------------------------------------ */

interface NavItem {
  view: AppView
  label: string
  icon: React.ReactNode
}

const navByRole: Record<UserRole, NavItem[]> = {
  ADMIN: [
    { view: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { view: 'users', label: 'Usuarios', icon: <Users className="w-5 h-5" /> },
    { view: 'videos', label: 'Videos Sala de Espera', icon: <Video className="w-5 h-5" /> },
    { view: 'config', label: 'Configuración', icon: <Settings className="w-5 h-5" /> },
  ],
  OPERADOR: [
    { view: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { view: 'patients', label: 'Pacientes', icon: <HeartPulse className="w-5 h-5" /> },
    { view: 'agenda', label: 'Agenda Médica', icon: <CalendarDays className="w-5 h-5" /> },
    { view: 'appointments', label: 'Turnos', icon: <ClipboardList className="w-5 h-5" /> },
  ],
  MEDICO: [
    { view: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { view: 'agenda', label: 'Mi Agenda', icon: <CalendarDays className="w-5 h-5" /> },
    { view: 'clinical-history', label: 'Historias Clínicas', icon: <FileText className="w-5 h-5" /> },
  ],
  ENFERMERO: [
    { view: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { view: 'agenda', label: 'Mi Agenda', icon: <CalendarDays className="w-5 h-5" /> },
  ],
}

const roleLabels: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  OPERADOR: 'Operador',
  MEDICO: 'Médico',
  ENFERMERO: 'Enfermero',
}

/* ------------------------------------------------------------------ */
/*  Sidebar sub-component                                             */
/* ------------------------------------------------------------------ */

function SidebarNav({
  items,
  currentView,
  onNavigate,
  collapsed,
}: {
  items: NavItem[]
  currentView: AppView
  onNavigate: (view: AppView) => void
  collapsed: boolean
}) {
  return (
    <nav className="flex flex-col gap-1 px-2">
      {items.map((item) => {
        const isActive = currentView === item.view
        const btn = (
          <button
            key={item.view}
            onClick={() => onNavigate(item.view)}
            className={`
              flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-sm font-medium
              transition-colors cursor-pointer
              ${
                isActive
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'text-emerald-700/70 hover:bg-emerald-50 hover:text-emerald-800'
              }
              ${collapsed ? 'justify-center px-2' : ''}
            `}
          >
            <span className="shrink-0">{item.icon}</span>
            {!collapsed && <span>{item.label}</span>}
          </button>
        )

        if (collapsed) {
          return (
            <Tooltip key={item.view}>
              <TooltipTrigger asChild>{btn}</TooltipTrigger>
              <TooltipContent side="right">{item.label}</TooltipContent>
            </Tooltip>
          )
        }

        return btn
      })}
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/*  AppLayout                                                         */
/* ------------------------------------------------------------------ */

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const user = useAppStore((s) => s.user)
  const currentView = useAppStore((s) => s.currentView)
  const setCurrentView = useAppStore((s) => s.setCurrentView)
  const setShowWaitingRoom = useAppStore((s) => s.setShowWaitingRoom)
  const logout = useAppStore((s) => s.logout)

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  if (!user) return null

  const navItems = navByRole[user.role] ?? []
  const initials = `${user.name.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()

  const handleNavigate = (view: AppView) => {
    setCurrentView(view)
    setMobileOpen(false)
  }

  const handleLogout = async () => {
    logout()
    await signOut({ redirect: false })
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* ---- Top Header ---- */}
      <header className="sticky top-0 z-40 flex items-center justify-between h-14 px-4 bg-white border-b border-emerald-100 shadow-sm">
        <div className="flex items-center gap-3">
          {/* Mobile hamburger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden text-emerald-700">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-0 bg-emerald-900 text-white border-none">
              <SheetHeader className="p-4 pb-2">
                <SheetTitle className="flex items-center gap-2 text-white">
                  <Stethoscope className="w-5 h-5" />
                  Medassist
                </SheetTitle>
              </SheetHeader>
              <Separator className="bg-emerald-700" />
              <div className="flex flex-col gap-1 p-2 mt-2">
                <SidebarNav
                  items={navItems}
                  currentView={currentView}
                  onNavigate={handleNavigate}
                  collapsed={false}
                />
              </div>
              <div className="mt-auto p-4">
                <Button
                  variant="ghost"
                  className="w-full justify-start text-emerald-200 hover:text-white hover:bg-emerald-800"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Cerrar Sesión
                </Button>
              </div>
            </SheetContent>
          </Sheet>

          {/* Desktop brand */}
          <div className="hidden lg:flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-600">
              <Stethoscope className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-emerald-800 text-lg">Medassist</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Sala de Espera button - opens in new tab for TV/monitor display */}
          <Button
            variant="outline"
            size="sm"
            className="border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
            onClick={() => window.open('/?view=waiting-room', '_blank')}
          >
            <Monitor className="w-4 h-4 mr-1.5" />
            <span className="hidden sm:inline">Sala de Espera</span>
          </Button>

          <Separator orientation="vertical" className="h-6 bg-emerald-200" />

          {/* User info */}
          <div className="flex items-center gap-2">
            <Avatar className="w-8 h-8 bg-emerald-100 border border-emerald-200">
              <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-emerald-900 leading-tight">
                {user.name} {user.lastName}
              </p>
              <p className="text-xs text-emerald-600/70 leading-tight">
                {roleLabels[user.role]}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="text-emerald-600 hover:text-red-600 hover:bg-red-50"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* ---- Desktop Sidebar ---- */}
        <aside
          className={`
            hidden lg:flex flex-col bg-emerald-900 text-white border-r border-emerald-800
            transition-all duration-300 ease-in-out
            ${sidebarCollapsed ? 'w-16' : 'w-60'}
          `}
        >
          {/* Sidebar header */}
          <div className="flex items-center justify-between h-12 px-3">
            {!sidebarCollapsed && (
              <span className="text-emerald-200 text-xs font-semibold uppercase tracking-wider">
                Navegación
              </span>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="ml-auto text-emerald-300 hover:text-white hover:bg-emerald-800 w-7 h-7"
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            >
              {sidebarCollapsed ? (
                <Menu className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </Button>
          </div>

          <Separator className="bg-emerald-700" />

          {/* Nav items */}
          <div className="flex-1 py-2">
            <SidebarNav
              items={navItems}
              currentView={currentView}
              onNavigate={handleNavigate}
              collapsed={sidebarCollapsed}
            />
          </div>

          {/* Footer */}
          {!sidebarCollapsed && (
            <div className="p-3 border-t border-emerald-700">
              <p className="text-emerald-400 text-xs text-center">
                Medassist &copy; 2026
              </p>
            </div>
          )}
        </aside>

        {/* ---- Main Content ---- */}
        <main className="flex-1 flex flex-col overflow-auto">
          <div className="flex-1 p-4 md:p-6">{children}</div>

          {/* Footer */}
          <footer className="border-t border-emerald-100 bg-white py-3 px-4 text-center">
            <p className="text-xs text-emerald-600/50">
              Medassist &copy; 2026 &mdash; Sistema de Gestión Médica
            </p>
          </footer>
        </main>
      </div>
    </div>
  )
}
