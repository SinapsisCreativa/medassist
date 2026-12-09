'use client'

import { useEffect, useState } from 'react'
import {
  Users,
  Stethoscope,
  HeartPulse,
  UserRound,
  CalendarCheck,
  CalendarDays,
  Loader2,
  Bell,
  ClipboardList,
  User,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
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

interface DashboardStats {
  totalUsers: number
  totalDoctors: number
  totalNurses: number
  totalPatients: number
  todayAppointments: number
  tomorrowAppointments: number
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

interface StatCardProps {
  title: string
  value: number
  icon: React.ReactNode
  iconBg: string
  iconColor: string
}

function StatCard({ title, value, icon, iconBg, iconColor }: StatCardProps) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={`rounded-lg p-2 ${iconBg}`}>
          <div className={iconColor}>{icon}</div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold">{value}</div>
      </CardContent>
    </Card>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  // Reminders state
  const [sendingReminders, setSendingReminders] = useState(false)
  const [remindersResult, setRemindersResult] = useState<RemindersResponse | null>(null)

  // Daily list state
  const [dailyListLoading, setDailyListLoading] = useState(false)
  const [dailyList, setDailyList] = useState<DailyListResponse | null>(null)

  useEffect(() => {
    async function fetchStats() {
      try {
        const today = new Date().toISOString().split('T')[0]
        const tomorrow = new Date()
        tomorrow.setDate(tomorrow.getDate() + 1)
        const tomorrowStr = tomorrow.toISOString().split('T')[0]

        const [usersRes, doctorsRes, patientsRes, todayAptRes, tomorrowAptRes] =
          await Promise.all([
            fetch('/api/users'),
            fetch('/api/doctors'),
            fetch('/api/patients'),
            fetch(`/api/appointments?date=${today}`),
            fetch(`/api/appointments?date=${tomorrowStr}`),
          ])

        if (!usersRes.ok || !doctorsRes.ok || !patientsRes.ok) {
          throw new Error('Error al obtener datos del dashboard')
        }

        const users = await usersRes.json()
        const doctors = await doctorsRes.json()
        const patients = await patientsRes.json()
        const todayApt = await todayAptRes.json()
        const tomorrowApt = await tomorrowAptRes.json()

        const nurses = users.filter(
          (u: { role: string }) => u.role === 'ENFERMERO'
        )

        setStats({
          totalUsers: users.length,
          totalDoctors: doctors.length,
          totalNurses: nurses.length,
          totalPatients: patients.length,
          todayAppointments: todayApt.length || 0,
          tomorrowAppointments: tomorrowApt.length || 0,
        })
      } catch (error) {
        console.error('Error fetching dashboard stats:', error)
        toast.error('Error al cargar las estadísticas del dashboard')
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <span className="ml-3 text-muted-foreground">Cargando dashboard...</span>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">No se pudieron cargar las estadísticas.</p>
      </div>
    )
  }

  const cards: StatCardProps[] = [
    {
      title: 'Total Usuarios',
      value: stats.totalUsers,
      icon: <Users className="h-5 w-5" />,
      iconBg: 'bg-emerald-100 dark:bg-emerald-950',
      iconColor: 'text-emerald-600',
    },
    {
      title: 'Médicos',
      value: stats.totalDoctors,
      icon: <Stethoscope className="h-5 w-5" />,
      iconBg: 'bg-teal-100 dark:bg-teal-950',
      iconColor: 'text-teal-600',
    },
    {
      title: 'Enfermeros',
      value: stats.totalNurses,
      icon: <HeartPulse className="h-5 w-5" />,
      iconBg: 'bg-cyan-100 dark:bg-cyan-950',
      iconColor: 'text-cyan-600',
    },
    {
      title: 'Pacientes',
      value: stats.totalPatients,
      icon: <UserRound className="h-5 w-5" />,
      iconBg: 'bg-amber-100 dark:bg-amber-950',
      iconColor: 'text-amber-600',
    },
    {
      title: 'Turnos Hoy',
      value: stats.todayAppointments,
      icon: <CalendarCheck className="h-5 w-5" />,
      iconBg: 'bg-green-100 dark:bg-green-950',
      iconColor: 'text-green-600',
    },
    {
      title: 'Turnos Mañana',
      value: stats.tomorrowAppointments,
      icon: <CalendarDays className="h-5 w-5" />,
      iconBg: 'bg-lime-100 dark:bg-lime-950',
      iconColor: 'text-lime-600',
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
        <p className="text-muted-foreground">
          Resumen general del sistema MedAssist
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <StatCard key={card.title} {...card} />
        ))}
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
