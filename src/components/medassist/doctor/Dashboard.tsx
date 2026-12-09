'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CalendarDays, Clock, CheckCircle2, Hourglass, Stethoscope } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

interface Appointment {
  id: string
  status: string
  date: string
  time: string
  patient: {
    id: string
    firstName: string
    lastName: string
  }
}

export default function DoctorDashboard() {
  const { user } = useAppStore()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)

  const today = format(new Date(), 'yyyy-MM-dd')
  const todayFormatted = format(new Date(), "EEEE d 'de' MMMM, yyyy", { locale: es })

  useEffect(() => {
    if (!user?.doctorId) return

    const fetchAppointments = async () => {
      try {
        const res = await fetch(`/api/appointments?doctorId=${user.doctorId}&date=${today}`)
        if (res.ok) {
          const data = await res.json()
          setAppointments(data)
        }
      } catch (error) {
        console.error('Error fetching appointments:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchAppointments()
  }, [user?.doctorId, today])

  const pendingCount = appointments.filter(a => a.status === 'PENDING').length
  const inProgressCount = appointments.filter(a => a.status === 'IN_PROGRESS' || a.status === 'CALLED').length
  const completedCount = appointments.filter(a => a.status === 'COMPLETED').length

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
          <Stethoscope className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Bienvenido, Dr. {user?.lastName}
          </h1>
          <p className="text-muted-foreground flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" />
            {todayFormatted}
          </p>
        </div>
        {user?.specialty && (
          <Badge variant="secondary" className="ml-2 capitalize">
            {user.specialty}
          </Badge>
        )}
      </div>

      {/* Today's count */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Turnos de Hoy
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-10 w-16 animate-pulse rounded bg-muted" />
          ) : (
            <p className="text-4xl font-bold text-foreground">{appointments.length}</p>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Hourglass className="h-4 w-4 text-amber-500" />
              Pendientes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-8 w-12 animate-pulse rounded bg-muted" />
            ) : (
              <p className="text-3xl font-bold text-amber-600">{pendingCount}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4 text-blue-500" />
              En Atención
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-8 w-12 animate-pulse rounded bg-muted" />
            ) : (
              <p className="text-3xl font-bold text-blue-600">{inProgressCount}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              Completados
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-8 w-12 animate-pulse rounded bg-muted" />
            ) : (
              <p className="text-3xl font-bold text-emerald-600">{completedCount}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
