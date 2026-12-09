'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CalendarDays, Heart } from 'lucide-react'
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

export default function NurseDashboard() {
  const { user } = useAppStore()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)

  const today = format(new Date(), 'yyyy-MM-dd')
  const todayFormatted = format(new Date(), "EEEE d 'de' MMMM, yyyy", { locale: es })

  useEffect(() => {
    if (!user?.nurseId) return

    const fetchAppointments = async () => {
      try {
        const res = await fetch(`/api/appointments?nurseId=${user.nurseId}&date=${today}`)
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
  }, [user?.nurseId, today])

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-900/30">
          <Heart className="h-6 w-6 text-rose-600 dark:text-rose-400" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Bienvenido/a, {user?.name} {user?.lastName}
          </h1>
          <p className="text-muted-foreground flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4" />
            {todayFormatted}
          </p>
        </div>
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
    </div>
  )
}
