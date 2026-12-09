'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { CalendarDays } from 'lucide-react'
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

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; className?: string }> = {
  PENDING: { label: 'Pendiente', variant: 'secondary', className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800' },
  CALLED: { label: 'Llamado', variant: 'default', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
  IN_PROGRESS: { label: 'En Atención', variant: 'default', className: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800' },
  COMPLETED: { label: 'Completado', variant: 'secondary', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' },
  CANCELLED: { label: 'Cancelado', variant: 'destructive' },
}

export default function NurseAgenda() {
  const { user } = useAppStore()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)

  const today = format(new Date(), 'yyyy-MM-dd')
  const todayFormatted = format(new Date(), "EEEE d 'de' MMMM, yyyy", { locale: es })

  const fetchAppointments = useCallback(async () => {
    if (!user?.nurseId) return

    setLoading(true)
    try {
      const res = await fetch(
        `/api/appointments?nurseId=${user.nurseId}&date=${today}`
      )
      if (res.ok) {
        const data = await res.json()
        setAppointments(data)
      }
    } catch (error) {
      console.error('Error fetching appointments:', error)
    } finally {
      setLoading(false)
    }
  }, [user?.nurseId, today])

  useEffect(() => {
    fetchAppointments()
  }, [fetchAppointments])

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Mi Agenda
            </CardTitle>
            <span className="text-sm font-medium capitalize text-muted-foreground">
              {todayFormatted}
            </span>
          </div>
        </CardHeader>
      </Card>

      {/* Appointments Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            </div>
          ) : appointments.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <CalendarDays className="mb-3 h-12 w-12 opacity-40" />
              <p className="text-lg font-medium">Sin turnos</p>
              <p className="text-sm">No hay turnos programados para hoy</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Hora</TableHead>
                  <TableHead>Paciente</TableHead>
                  <TableHead className="w-[130px]">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((appointment) => {
                  const status = statusConfig[appointment.status] || statusConfig.PENDING

                  return (
                    <TableRow key={appointment.id}>
                      <TableCell className="font-mono font-medium">
                        {appointment.time}
                      </TableCell>
                      <TableCell className="font-medium">
                        {appointment.patient.firstName} {appointment.patient.lastName}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={status.variant}
                          className={status.className}
                        >
                          {status.label}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
