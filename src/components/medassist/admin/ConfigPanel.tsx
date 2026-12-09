'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  CalendarClock,
  Bell,
  ClipboardList,
  Plus,
  Trash2,
  Loader2,
  Clock,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import EmailTemplateEditor from './EmailTemplateEditor'

interface DoctorOption {
  id: string
  user: { name: string; lastName: string }
  specialty: string
}

interface ScheduleData {
  id: string
  doctorId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  doctor: {
    user: { name: string; lastName: string }
  }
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

const dayNames: Record<number, string> = {
  0: 'Domingo',
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
}

interface ScheduleFormData {
  doctorId: string
  dayOfWeek: number
  startTime: string
  endTime: string
}

const emptyScheduleForm: ScheduleFormData = {
  doctorId: '',
  dayOfWeek: 1,
  startTime: '08:00',
  endTime: '16:00',
}

export default function ConfigPanel() {
  // Schedule management state
  const [doctors, setDoctors] = useState<DoctorOption[]>([])
  const [schedules, setSchedules] = useState<ScheduleData[]>([])
  const [schedulesLoading, setSchedulesLoading] = useState(true)
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false)
  const [scheduleForm, setScheduleForm] = useState<ScheduleFormData>(emptyScheduleForm)
  const [savingSchedule, setSavingSchedule] = useState(false)

  // Reminders state
  const [sendingReminders, setSendingReminders] = useState(false)
  const [remindersResult, setRemindersResult] = useState<RemindersResponse | null>(null)

  // Daily list state
  const [dailyListLoading, setDailyListLoading] = useState(false)
  const [dailyList, setDailyList] = useState<DailyListResponse | null>(null)

  const fetchDoctorsAndSchedules = useCallback(async () => {
    try {
      const [doctorsRes, schedulesRes] = await Promise.all([
        fetch('/api/doctors'),
        fetch('/api/schedules'),
      ])

      if (!doctorsRes.ok || !schedulesRes.ok) {
        throw new Error('Error al obtener datos')
      }

      const doctorsData = await doctorsRes.json()
      const schedulesData = await schedulesRes.json()

      setDoctors(
        doctorsData.map((d: DoctorOption & { user: { name: string; lastName: string }; specialty: string }) => ({
          id: d.id,
          user: d.user,
          specialty: d.specialty,
        }))
      )
      setSchedules(schedulesData)
    } catch (error) {
      console.error('Error fetching config data:', error)
      toast.error('Error al cargar datos de configuración')
    } finally {
      setSchedulesLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDoctorsAndSchedules()
  }, [fetchDoctorsAndSchedules])

  async function handleCreateSchedule() {
    if (!scheduleForm.doctorId) {
      toast.error('Seleccione un médico')
      return
    }
    setSavingSchedule(true)
    try {
      const res = await fetch('/api/schedules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(scheduleForm),
      })
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Error al crear horario')
      }
      toast.success('Horario creado correctamente')
      setScheduleDialogOpen(false)
      setScheduleForm(emptyScheduleForm)
      await fetchDoctorsAndSchedules()
    } catch (error) {
      console.error('Error creating schedule:', error)
      toast.error(error instanceof Error ? error.message : 'Error al crear horario')
    } finally {
      setSavingSchedule(false)
    }
  }

  async function handleDeleteSchedule(id: string) {
    try {
      const res = await fetch(`/api/schedules?id=${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Error al eliminar horario')
      toast.success('Horario eliminado correctamente')
      await fetchDoctorsAndSchedules()
    } catch (error) {
      console.error('Error deleting schedule:', error)
      toast.error('Error al eliminar horario')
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

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Configuración</h2>
        <p className="text-muted-foreground">
          Administrar horarios, recordatorios y listas diarias
        </p>
      </div>

      {/* Schedule Templates Section */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-emerald-100 p-2 dark:bg-emerald-950">
                <CalendarClock className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <CardTitle>Horarios de Médicos</CardTitle>
                <CardDescription>
                  Configure los horarios de atención de cada médico
                </CardDescription>
              </div>
            </div>
            <Button
              onClick={() => setScheduleDialogOpen(true)}
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              <Plus className="mr-2 h-4 w-4" />
              Nuevo Horario
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {schedulesLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
              <span className="ml-2 text-sm text-muted-foreground">Cargando horarios...</span>
            </div>
          ) : schedules.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">
              No hay horarios configurados
            </p>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Médico</TableHead>
                    <TableHead>Día</TableHead>
                    <TableHead>Inicio</TableHead>
                    <TableHead>Fin</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedules.map((schedule) => (
                    <TableRow key={schedule.id}>
                      <TableCell className="font-medium">
                        Dr. {schedule.doctor.user.name} {schedule.doctor.user.lastName}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{dayNames[schedule.dayOfWeek]}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          {schedule.startTime}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3 text-muted-foreground" />
                          {schedule.endTime}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteSchedule(schedule.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reminders Section */}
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

      {/* Email Template Editor Section */}
      <EmailTemplateEditor />

      {/* Daily List Section */}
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
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Hora</TableHead>
                        <TableHead>Paciente</TableHead>
                        <TableHead>DNI</TableHead>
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
                          <TableCell>{apt.patientDni}</TableCell>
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

      {/* Create Schedule Dialog */}
      <Dialog open={scheduleDialogOpen} onOpenChange={setScheduleDialogOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Nuevo Horario</DialogTitle>
            <DialogDescription>
              Configure un nuevo horario de atención para un médico.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="schedule-doctor">Médico *</Label>
              <Select
                value={scheduleForm.doctorId}
                onValueChange={(value) =>
                  setScheduleForm({ ...scheduleForm, doctorId: value })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccionar médico" />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((doctor) => (
                    <SelectItem key={doctor.id} value={doctor.id}>
                      Dr. {doctor.user.name} {doctor.user.lastName} - {doctor.specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="schedule-day">Día de la semana *</Label>
              <Select
                value={scheduleForm.dayOfWeek.toString()}
                onValueChange={(value) =>
                  setScheduleForm({ ...scheduleForm, dayOfWeek: parseInt(value) })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccionar día" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(dayNames).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="schedule-start">Hora inicio *</Label>
                <Input
                  id="schedule-start"
                  type="time"
                  value={scheduleForm.startTime}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, startTime: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="schedule-end">Hora fin *</Label>
                <Input
                  id="schedule-end"
                  type="time"
                  value={scheduleForm.endTime}
                  onChange={(e) =>
                    setScheduleForm({ ...scheduleForm, endTime: e.target.value })
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setScheduleDialogOpen(false)}
              disabled={savingSchedule}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateSchedule}
              disabled={savingSchedule}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {savingSchedule && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crear Horario
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
