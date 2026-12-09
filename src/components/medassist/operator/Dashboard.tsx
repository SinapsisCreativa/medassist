'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Users, CalendarDays, CalendarClock, Stethoscope, UserPlus, CalendarPlus, LayoutGrid, Bell, ClipboardList, Loader2, User, Clock } from 'lucide-react'
import { useAppStore, type OperatorView } from '@/lib/store'
import { format, addDays } from 'date-fns'
import { toast } from 'sonner'

interface DashboardStats {
  totalPatients: number
  appointmentsToday: number
  appointmentsTomorrow: number
  activeDoctors: number
}

interface RemindersResponse {
  message: string
  date: string
  sent: number
  logged: number
  failed: number
  results: Array<{ patient: string; email: string; status: string }>
  testInfo: {
    using: string
    testAccountUrl?: string
    message?: string
  } | null
}

interface DailyListEntry {
  patientName: string
  patientDni: string
  patientPhone: string
  time: string
  doctorName: string | null
  specialty: string | null
  nurseName: string | null
  status: string
}

interface DailyListResponse {
  date: string
  appointments: DailyListEntry[]
  total: number
}

export default function OperatorDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalPatients: 0,
    appointmentsToday: 0,
    appointmentsTomorrow: 0,
    activeDoctors: 0,
  })
  const [loading, setLoading] = useState(true)
  const setCurrentView = useAppStore((s) => s.setCurrentView)

  // Reminders state
  const [sendingReminders, setSendingReminders] = useState(false)
  const [remindersResult, setRemindersResult] = useState<RemindersResponse | null>(null)

  // Daily list state
  const [dailyListLoading, setDailyListLoading] = useState(false)
  const [dailyList, setDailyList] = useState<DailyListResponse | null>(null)

  useEffect(() => {
    fetchStats()
  }, [])

  async function fetchStats() {
    try {
      setLoading(true)
      const today = format(new Date(), 'yyyy-MM-dd')
      const tomorrow = format(addDays(new Date(), 1), 'yyyy-MM-dd')

      const [patientsRes, appointmentsTodayRes, appointmentsTomorrowRes, doctorsRes] = await Promise.all([
        fetch('/api/patients'),
        fetch(`/api/appointments?date=${today}`),
        fetch(`/api/appointments?date=${tomorrow}`),
        fetch('/api/doctors'),
      ])

      const patients = await patientsRes.json()
      const appointmentsToday = await appointmentsTodayRes.json()
      const appointmentsTomorrow = await appointmentsTomorrowRes.json()
      const doctors = await doctorsRes.json()

      setStats({
        totalPatients: Array.isArray(patients) ? patients.length : 0,
        appointmentsToday: Array.isArray(appointmentsToday) ? appointmentsToday.length : 0,
        appointmentsTomorrow: Array.isArray(appointmentsTomorrow) ? appointmentsTomorrow.length : 0,
        activeDoctors: Array.isArray(doctors) ? doctors.filter((d: { user: { active: boolean } }) => d.user?.active).length : 0,
      })
    } catch {
      toast.error('Error al cargar las estadísticas')
    } finally {
      setLoading(false)
    }
  }

  async function handleSendReminders() {
    setSendingReminders(true)
    setRemindersResult(null)
    try {
      const res = await fetch('/api/send-reminders', { method: 'POST' })
      if (!res.ok) throw new Error('Error al enviar recordatorios')
      const data: RemindersResponse = await res.json()
      setRemindersResult(data)
      toast.success(data.message)
    } catch (error) {
      console.error('Error sending reminders:', error)
      toast.error('Error al enviar recordatorios')
    } finally {
      setSendingReminders(false)
    }
  }

  async function handleFetchDailyList() {
    setDailyListLoading(true)
    try {
      const res = await fetch('/api/daily-list')
      if (!res.ok) throw new Error('Error al obtener lista diaria')
      const data: DailyListResponse = await res.json()
      setDailyList(data)
      toast.success(`Lista del ${data.date}: ${data.total} turnos`)
    } catch (error) {
      console.error('Error fetching daily list:', error)
      toast.error('Error al obtener la lista diaria')
    } finally {
      setDailyListLoading(false)
    }
  }

  const statCards = [
    {
      title: 'Pacientes registrados',
      value: stats.totalPatients,
      icon: Users,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
    },
    {
      title: 'Turnos hoy',
      value: stats.appointmentsToday,
      icon: CalendarDays,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: 'Turnos mañana',
      value: stats.appointmentsTomorrow,
      icon: CalendarClock,
      color: 'text-sky-600',
      bg: 'bg-sky-50',
    },
    {
      title: 'Médicos activos',
      value: stats.activeDoctors,
      icon: Stethoscope,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
    },
  ]

  const quickActions = [
    {
      label: 'Nuevo Paciente',
      icon: UserPlus,
      view: 'patients' as OperatorView,
      color: 'bg-emerald-600 hover:bg-emerald-700',
    },
    {
      label: 'Nuevo Turno',
      icon: CalendarPlus,
      view: 'appointments' as OperatorView,
      color: 'bg-amber-600 hover:bg-amber-700',
    },
    {
      label: 'Ver Agenda',
      icon: LayoutGrid,
      view: 'agenda' as OperatorView,
      color: 'bg-sky-600 hover:bg-sky-700',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">Resumen general del sistema</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <div className={`rounded-lg p-2 ${card.bg}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="h-8 w-16 animate-pulse rounded bg-muted" />
              ) : (
                <div className="text-3xl font-bold">{card.value}</div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="mb-4 text-lg font-semibold">Acciones rápidas</h3>
        <div className="flex flex-wrap gap-3">
          {quickActions.map((action) => (
            <Button
              key={action.label}
              className={`${action.color} text-white`}
              size="lg"
              onClick={() => setCurrentView(action.view)}
            >
              <action.icon className="mr-2 h-5 w-5" />
              {action.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Reminders & Daily List */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Reminders Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-amber-100 p-2 dark:bg-amber-950">
                <Bell className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <CardTitle>Recordatorios de Turnos</CardTitle>
                <CardDescription>
                  Envíe recordatorios por email a pacientes con turnos mañana
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleSendReminders}
              disabled={sendingReminders}
              className="bg-amber-600 hover:bg-amber-700"
            >
              {sendingReminders ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Bell className="mr-2 h-4 w-4" />
              )}
              Enviar Recordatorios
            </Button>

            {remindersResult && (
              <div className="rounded-lg border p-4 space-y-3 bg-muted/30">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="default">{remindersResult.date}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {remindersResult.sent ?? 0} enviados
                    {(remindersResult.failed ?? 0) > 0 && (
                      <span className="text-destructive">, {remindersResult.failed} fallidos</span>
                    )}
                  </span>
                </div>

                {remindersResult.testInfo && (
                  <div className="rounded-md border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 p-3 text-sm">
                    <p className="font-medium text-amber-800 dark:text-amber-300">
                      Modo prueba: {remindersResult.testInfo.using}
                    </p>
                    {remindersResult.testInfo.message && (
                      <p className="text-amber-700 dark:text-amber-400 mt-1">
                        {remindersResult.testInfo.message}
                      </p>
                    )}
                    {remindersResult.testInfo.testAccountUrl && (
                      <a
                        href={remindersResult.testInfo.testAccountUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-600 dark:text-amber-400 underline mt-1 inline-block"
                      >
                        Ver correos en Ethereal Email
                      </a>
                    )}
                  </div>
                )}

                {remindersResult.results && remindersResult.results.length > 0 && (
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {remindersResult.results.map((result, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-sm border-b pb-2 last:border-0"
                      >
                        <div className="flex items-center gap-2">
                          <User className="h-3 w-3 text-muted-foreground" />
                          <span>{result.patient}</span>
                        </div>
                        <Badge
                          variant={
                            result.status === 'sent' ? 'default' : 'destructive'
                          }
                          className="text-xs"
                        >
                          {result.status === 'sent' ? 'Enviado' : 'Fallido'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Daily List Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-teal-100 p-2 dark:bg-teal-950">
                <ClipboardList className="h-5 w-5 text-teal-600" />
              </div>
              <div>
                <CardTitle>Lista Diaria de Pacientes</CardTitle>
                <CardDescription>
                  Consulte la lista de pacientes con turnos para mañana
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleFetchDailyList}
              disabled={dailyListLoading}
              className="bg-teal-600 hover:bg-teal-700"
            >
              {dailyListLoading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ClipboardList className="mr-2 h-4 w-4" />
              )}
              Obtener Lista del Día
            </Button>

            {dailyList && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Badge variant="default">{dailyList.date}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {dailyList.total} turno(s) programado(s)
                  </span>
                </div>

                {dailyList.appointments.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No hay turnos para la fecha seleccionada
                  </p>
                ) : (
                  <div className="rounded-md border max-h-64 overflow-y-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Hora</TableHead>
                          <TableHead>Paciente</TableHead>
                          <TableHead>Profesional</TableHead>
                          <TableHead>Estado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {dailyList.appointments.map((apt, idx) => (
                          <TableRow key={idx}>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3 text-muted-foreground" />
                                {apt.time}
                              </div>
                            </TableCell>
                            <TableCell className="font-medium">
                              {apt.patientName}
                            </TableCell>
                            <TableCell>
                              {apt.doctorName || apt.nurseName || '-'}
                              {apt.specialty && (
                                <span className="text-muted-foreground text-xs ml-1">
                                  ({apt.specialty})
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="text-xs">
                                {apt.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
