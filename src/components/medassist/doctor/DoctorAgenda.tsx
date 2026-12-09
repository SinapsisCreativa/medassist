'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { ScrollArea } from '@/components/ui/scroll-area'
import { Phone, ChevronLeft, ChevronRight, CalendarDays, Plus, Loader2, Search } from 'lucide-react'
import { format, addDays, subDays } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'

interface Appointment {
  id: string
  patientId: string
  status: string
  date: string
  time: string
  patient: {
    id: string
    firstName: string
    lastName: string
    dni: string
    phone: string
    email: string
  }
  doctor?: {
    id: string
    specialty: string
    officeNumber: string
    user: {
      name: string
      lastName: string
    }
  }
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline'; className?: string }> = {
  PENDING: { label: 'Pendiente', variant: 'secondary', className: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800' },
  CALLED: { label: 'Llamado', variant: 'default', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
  IN_PROGRESS: { label: 'En Atención', variant: 'default', className: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200 dark:border-purple-800' },
  COMPLETED: { label: 'Completado', variant: 'secondary', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' },
  CANCELLED: { label: 'Cancelado', variant: 'destructive' },
}

// Tipo para pacientes (búsqueda en el diálogo de nuevo turno)
interface PatientOption {
  id: string
  firstName: string
  lastName: string
  dni: string
}

export default function DoctorAgenda() {
  const { user, setCurrentView } = useAppStore()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [socket, setSocket] = useState<Socket | null>(null)
  const [callingId, setCallingId] = useState<string | null>(null)

  // Estado para el diálogo de nuevo turno
  const [newDialogOpen, setNewDialogOpen] = useState(false)
  const [patients, setPatients] = useState<PatientOption[]>([])
  const [patientsLoading, setPatientsLoading] = useState(false)
  const [patientSearch, setPatientSearch] = useState('')
  const [showPatientDropdown, setShowPatientDropdown] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState<PatientOption | null>(null)
  const [newTime, setNewTime] = useState('09:00')
  const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [saving, setSaving] = useState(false)
  const patientSearchRef = useRef<HTMLInputElement>(null)

  const dateStr = format(selectedDate, 'yyyy-MM-dd')
  const dateFormatted = format(selectedDate, "EEEE d 'de' MMMM, yyyy", { locale: es })

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io('/?XTransformPort=3003')

    newSocket.on('connect', () => {
      newSocket.emit('identify', { role: 'doctor' })
    })

    newSocket.on('call-confirmed', () => {
      // Call was confirmed by server
    })

    newSocket.on('connect_error', (err) => {
      console.error('Socket connection error:', err)
    })

    setSocket(newSocket)

    return () => {
      newSocket.disconnect()
    }
  }, [])

  // Fetch appointments for selected date
  const fetchAppointments = useCallback(async () => {
    if (!user?.doctorId) return

    setLoading(true)
    try {
      const res = await fetch(
        `/api/appointments?doctorId=${user.doctorId}&date=${dateStr}`
      )
      if (res.ok) {
        const data = await res.json()
        setAppointments(data)
      }
    } catch (error) {
      console.error('Error fetching appointments:', error)
      toast.error('Error al cargar los turnos')
    } finally {
      setLoading(false)
    }
  }, [user?.doctorId, dateStr])

  useEffect(() => {
    fetchAppointments()
  }, [fetchAppointments])

  // Handle calling a patient
  const handleCallPatient = async (appointment: Appointment) => {
    if (!user?.officeNumber || callingId) return

    setCallingId(appointment.id)
    const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
    const officeNumber = user.officeNumber

    try {
      // 1. Emit socket event
      if (socket) {
        socket.emit('call-patient', { patientName, officeNumber })
      }

      // 2. POST to /api/call-patient to persist
      await fetch('/api/call-patient', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientName, officeNumber }),
      })

      // 3. Update appointment status to CALLED
      await fetch('/api/appointments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: appointment.id, status: 'CALLED' }),
      })

      // 4. Show toast
      toast.success(`Llamando a ${patientName} - Consultorio ${officeNumber}`)

      // Refresh list
      fetchAppointments()
    } catch (error) {
      console.error('Error calling patient:', error)
      toast.error('Error al llamar al paciente')
    } finally {
      setCallingId(null)
    }
  }

  // Navigate to consultation view
  const handlePatientClick = (appointment: Appointment) => {
    // Store selected appointment/patient data in a way the consultation view can access
    // We'll use a custom approach through the store or sessionStorage
    sessionStorage.setItem('selectedAppointment', JSON.stringify(appointment))
    setCurrentView('consultation')
  }

  // Cargar pacientes para el diálogo de nuevo turno (solo cuando se abre)
  const fetchPatients = useCallback(async () => {
    setPatientsLoading(true)
    try {
      const res = await fetch('/api/patients')
      if (res.ok) {
        const data = await res.json()
        setPatients(Array.isArray(data) ? data : [])
      }
    } catch (error) {
      console.error('Error fetching patients:', error)
      toast.error('Error al cargar pacientes')
    } finally {
      setPatientsLoading(false)
    }
  }, [])

  function openNewDialog() {
    // Pre-selecciona la fecha actualmente visible en la agenda
    setNewDate(format(selectedDate, 'yyyy-MM-dd'))
    setNewTime('09:00')
    setSelectedPatient(null)
    setPatientSearch('')
    setShowPatientDropdown(false)
    setNewDialogOpen(true)
    // Cargar pacientes si aún no se cargaron
    if (patients.length === 0) {
      fetchPatients()
    }
  }

  const filteredPatients = patients.filter((p) => {
    if (!patientSearch) return true
    const term = patientSearch.toLowerCase()
    return (
      p.firstName.toLowerCase().includes(term) ||
      p.lastName.toLowerCase().includes(term) ||
      p.dni.toLowerCase().includes(term)
    )
  })

  function selectPatient(p: PatientOption) {
    setSelectedPatient(p)
    setPatientSearch(`${p.firstName} ${p.lastName}`)
    setShowPatientDropdown(false)
  }

  async function handleCreateAppointment() {
    if (!user?.doctorId) {
      toast.error('No se pudo identificar al médico logueado')
      return
    }
    if (!selectedPatient) {
      toast.error('Seleccione un paciente')
      return
    }
    if (!newDate || !newTime) {
      toast.error('Seleccione fecha y hora')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: selectedPatient.id,
          doctorId: user.doctorId,
          date: newDate,
          time: newTime,
          status: 'PENDING',
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Error al crear turno')
      }
      toast.success('Turno creado correctamente')
      setNewDialogOpen(false)
      // Si el turno es para la fecha visible, refrescar la agenda
      if (newDate === dateStr) {
        fetchAppointments()
      } else {
        // Saltar a la fecha del nuevo turno para que el médico lo vea
        setSelectedDate(new Date(newDate + 'T00:00:00'))
      }
    } catch (error) {
      console.error('Error creating appointment:', error)
      toast.error(error instanceof Error ? error.message : 'Error al crear turno')
    } finally {
      setSaving(false)
    }
  }

  // Date navigation
  const goToPreviousDay = () => setSelectedDate(prev => subDays(prev, 1))
  const goToNextDay = () => setSelectedDate(prev => addDays(prev, 1))
  const goToToday = () => setSelectedDate(new Date())

  const isToday = format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd')

  return (
    <div className="space-y-4">
      {/* Date Navigation */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5" />
              Mi Agenda
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={openNewDialog}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Plus className="mr-1 h-4 w-4" />
                Nuevo Turno
              </Button>
              {!isToday && (
                <Button variant="outline" size="sm" onClick={goToToday}>
                  Hoy
                </Button>
              )}
              <Button variant="outline" size="icon" onClick={goToPreviousDay}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="min-w-[200px] text-center text-sm font-medium capitalize">
                {dateFormatted}
              </span>
              <Button variant="outline" size="icon" onClick={goToNextDay}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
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
              <p className="text-sm">No hay turnos programados para este día</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Hora</TableHead>
                  <TableHead>Paciente</TableHead>
                  <TableHead className="w-[130px]">Estado</TableHead>
                  <TableHead className="w-[120px] text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map((appointment) => {
                  const status = statusConfig[appointment.status] || statusConfig.PENDING
                  const canCall = appointment.status === 'PENDING' || appointment.status === 'CALLED'

                  return (
                    <TableRow key={appointment.id}>
                      <TableCell className="font-mono font-medium">
                        {appointment.time}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => handlePatientClick(appointment)}
                          className="text-left font-medium text-foreground hover:text-primary hover:underline transition-colors"
                        >
                          {appointment.patient.firstName} {appointment.patient.lastName}
                        </button>
                        <p className="text-xs text-muted-foreground">
                          DNI: {appointment.patient.dni}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={status.variant}
                          className={status.className}
                        >
                          {status.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {canCall && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCallPatient(appointment)}
                            disabled={callingId === appointment.id}
                            className="gap-1.5"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {callingId === appointment.id ? 'Llamando...' : 'Llamar'}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Diálogo: Nuevo Turno */}
      <Dialog open={newDialogOpen} onOpenChange={setNewDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Nuevo Turno</DialogTitle>
            <DialogDescription>
              Agende un turno en su agenda. El paciente se asignará a:{' '}
              <span className="font-medium text-foreground">
                Dr. {user?.name} {user?.lastName}
                {user?.specialty ? ` (${user.specialty})` : ''}
              </span>
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            {/* Paciente con búsqueda */}
            <div className="grid gap-2">
              <Label htmlFor="doc-patient-search">Paciente *</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={patientSearchRef}
                  id="doc-patient-search"
                  value={patientSearch}
                  onChange={(e) => {
                    setPatientSearch(e.target.value)
                    setShowPatientDropdown(true)
                    setSelectedPatient(null)
                  }}
                  onFocus={() => setShowPatientDropdown(true)}
                  placeholder="Buscar por nombre o DNI..."
                  className="pl-9"
                />
                {showPatientDropdown && (
                  <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
                    <ScrollArea className="h-[200px]">
                      {patientsLoading ? (
                        <div className="flex items-center justify-center py-6">
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          <span className="ml-2 text-sm text-muted-foreground">Cargando pacientes...</span>
                        </div>
                      ) : filteredPatients.length === 0 ? (
                        <div className="py-6 text-center text-sm text-muted-foreground">
                          {patientSearch ? 'Sin resultados' : 'No hay pacientes cargados'}
                        </div>
                      ) : (
                        <div className="divide-y">
                          {filteredPatients.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => selectPatient(p)}
                              className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-accent transition-colors"
                            >
                              <span className="font-medium">
                                {p.firstName} {p.lastName}
                              </span>
                              <span className="text-xs text-muted-foreground">DNI: {p.dni}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </ScrollArea>
                  </div>
                )}
              </div>
              {selectedPatient && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Seleccionado: {selectedPatient.firstName} {selectedPatient.lastName} (DNI: {selectedPatient.dni})
                </p>
              )}
            </div>

            {/* Fecha y hora */}
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="doc-apt-date">Fecha *</Label>
                <Input
                  id="doc-apt-date"
                  type="date"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="doc-apt-time">Hora *</Label>
                <Input
                  id="doc-apt-time"
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setNewDialogOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleCreateAppointment}
              disabled={saving || !selectedPatient}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crear Turno
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
