'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Plus,
  Pencil,
  Trash2,
  Loader2,
  CalendarIcon,
  Search,
} from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface Doctor {
  id: string
  specialty: string
  officeNumber: string
  user: {
    name: string
    lastName: string
    active: boolean
  }
}

interface Nurse {
  id: string
  user: {
    name: string
    lastName: string
    active: boolean
  }
}

interface Patient {
  id: string
  firstName: string
  lastName: string
  dni: string
}

interface Appointment {
  id: string
  patientId: string
  doctorId: string | null
  nurseId: string | null
  date: string
  time: string
  status: string
  patient: {
    id: string
    firstName: string
    lastName: string
    dni: string
    phone: string
    email: string
  }
  doctor: {
    id: string
    user: {
      name: string
      lastName: string
    }
  } | null
  nurse: {
    id: string
    user: {
      name: string
      lastName: string
    }
  } | null
}

type AppointmentStatus = 'PENDING' | 'CALLED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

const STATUS_CONFIG: Record<AppointmentStatus, { label: string; className: string }> = {
  PENDING: { label: 'Pendiente', className: 'bg-amber-100 text-amber-800 border-amber-200' },
  CALLED: { label: 'Llamado', className: 'bg-orange-100 text-orange-800 border-orange-200' },
  IN_PROGRESS: { label: 'En atención', className: 'bg-sky-100 text-sky-800 border-sky-200' },
  COMPLETED: { label: 'Completado', className: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  CANCELLED: { label: 'Cancelado', className: 'bg-red-100 text-red-800 border-red-200' },
}

interface AppointmentFormData {
  patientId: string
  doctorId: string
  nurseId: string
  professionalType: 'doctor' | 'nurse'
  date: string
  time: string
  status: AppointmentStatus
}

const emptyForm: AppointmentFormData = {
  patientId: '',
  doctorId: '',
  nurseId: '',
  professionalType: 'doctor',
  date: format(new Date(), 'yyyy-MM-dd'),
  time: '09:00',
  status: 'PENDING',
}

export default function AppointmentManagement() {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [nurses, setNurses] = useState<Nurse[]>([])
  const [patients, setPatients] = useState<Patient[]>([])
  const [selectedProfessionalId, setSelectedProfessionalId] = useState<string>('all')
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null)
  const [deletingAppointment, setDeletingAppointment] = useState<Appointment | null>(null)
  const [formData, setFormData] = useState<AppointmentFormData>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [patientSearch, setPatientSearch] = useState('')
  const [showPatientDropdown, setShowPatientDropdown] = useState(false)

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await fetch('/api/doctors')
      if (!res.ok) throw new Error('Error fetching doctors')
      const data = await res.json()
      setDoctors(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Error al cargar médicos')
    }
  }, [])

  const fetchNurses = useCallback(async () => {
    try {
      const res = await fetch('/api/nurses')
      if (!res.ok) throw new Error('Error fetching nurses')
      const data = await res.json()
      setNurses(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Error al cargar enfermeros')
    }
  }, [])

  const fetchPatients = useCallback(async () => {
    try {
      const res = await fetch('/api/patients')
      if (!res.ok) throw new Error('Error fetching patients')
      const data = await res.json()
      setPatients(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Error al cargar pacientes')
    }
  }, [])

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true)
      const dateStr = format(selectedDate, 'yyyy-MM-dd')
      let url = `/api/appointments?date=${dateStr}`
      if (selectedProfessionalId !== 'all') {
        const [type, id] = selectedProfessionalId.split(':')
        if (type === 'doctor') {
          url += `&doctorId=${id}`
        } else if (type === 'nurse') {
          url += `&nurseId=${id}`
        }
      }
      const res = await fetch(url)
      if (!res.ok) throw new Error('Error fetching appointments')
      const data = await res.json()
      setAppointments(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Error al cargar turnos')
    } finally {
      setLoading(false)
    }
  }, [selectedDate, selectedProfessionalId])

  useEffect(() => {
    fetchDoctors()
    fetchNurses()
    fetchPatients()
  }, [fetchDoctors, fetchNurses, fetchPatients])

  useEffect(() => {
    fetchAppointments()
  }, [fetchAppointments])

  // Helper to build the professional composite key
  function professionalKey(type: 'doctor' | 'nurse', id: string) {
    return `${type}:${id}`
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

  function getStatusBadge(status: string) {
    const config = STATUS_CONFIG[status as AppointmentStatus]
    if (!config) return <Badge variant="outline">{status}</Badge>
    return (
      <Badge variant="outline" className={cn('font-medium', config.className)}>
        {config.label}
      </Badge>
    )
  }

  function openCreateDialog() {
    setEditingAppointment(null)
    let initialDoctorId = ''
    let initialNurseId = ''
    let initialType: 'doctor' | 'nurse' = 'doctor'
    if (selectedProfessionalId !== 'all') {
      const [type, id] = selectedProfessionalId.split(':')
      initialType = type as 'doctor' | 'nurse'
      if (type === 'doctor') initialDoctorId = id
      else initialNurseId = id
    }
    setFormData({
      ...emptyForm,
      date: format(selectedDate, 'yyyy-MM-dd'),
      doctorId: initialDoctorId,
      nurseId: initialNurseId,
      professionalType: initialType,
    })
    setPatientSearch('')
    setDialogOpen(true)
  }

  function openEditDialog(appointment: Appointment) {
    setEditingAppointment(appointment)
    setFormData({
      patientId: appointment.patientId,
      doctorId: appointment.doctorId ?? '',
      nurseId: appointment.nurseId ?? '',
      professionalType: appointment.doctorId ? 'doctor' : 'nurse',
      date: appointment.date,
      time: appointment.time,
      status: appointment.status as AppointmentStatus,
    })
    setEditDialogOpen(true)
  }

  function openDeleteDialog(appointment: Appointment) {
    setDeletingAppointment(appointment)
    setDeleteDialogOpen(true)
  }

  async function handleCreate() {
    const hasProfessional = formData.professionalType === 'doctor' ? formData.doctorId : formData.nurseId
    if (!formData.patientId || !hasProfessional || !formData.date || !formData.time) {
      toast.error('Complete todos los campos obligatorios')
      return
    }

    try {
      setSaving(true)
      const body: Record<string, string> = {
        patientId: formData.patientId,
        date: formData.date,
        time: formData.time,
        status: 'PENDING',
      }
      if (formData.professionalType === 'doctor') {
        body.doctorId = formData.doctorId
      } else {
        body.nurseId = formData.nurseId
      }
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Error creating appointment')
      }
      toast.success('Turno creado correctamente')
      setDialogOpen(false)
      fetchAppointments()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al crear turno')
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit() {
    if (!editingAppointment) return
    try {
      setSaving(true)
      const body: Record<string, unknown> = {
        id: editingAppointment.id,
        time: formData.time,
        status: formData.status,
        doctorId: formData.professionalType === 'doctor' ? (formData.doctorId || null) : null,
        nurseId: formData.professionalType === 'nurse' ? (formData.nurseId || null) : null,
      }
      const res = await fetch('/api/appointments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Error updating appointment')
      }
      toast.success('Turno actualizado correctamente')
      setEditDialogOpen(false)
      setEditingAppointment(null)
      fetchAppointments()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al actualizar turno')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deletingAppointment) return
    try {
      setSaving(true)
      const res = await fetch(`/api/appointments?id=${deletingAppointment.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Error deleting appointment')
      }
      toast.success('Turno eliminado correctamente')
      setDeleteDialogOpen(false)
      setDeletingAppointment(null)
      fetchAppointments()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al eliminar turno')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Turnos</h2>
          <p className="text-muted-foreground">Gestión de turnos médicos</p>
        </div>
        <Button onClick={openCreateDialog} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Turno
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label>Profesional</Label>
          <Select value={selectedProfessionalId} onValueChange={setSelectedProfessionalId}>
            <SelectTrigger className="w-[280px]">
              <SelectValue placeholder="Todos los profesionales" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos los profesionales</SelectItem>
              {doctors.map((doctor) => (
                <SelectItem key={professionalKey('doctor', doctor.id)} value={professionalKey('doctor', doctor.id)}>
                  Dr. {doctor.user.lastName}, {doctor.user.name} - {doctor.specialty}
                </SelectItem>
              ))}
              {nurses.map((nurse) => (
                <SelectItem key={professionalKey('nurse', nurse.id)} value={professionalKey('nurse', nurse.id)}>
                  Enf. {nurse.user.lastName}, {nurse.user.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Fecha</Label>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'w-[250px] justify-start text-left font-normal',
                  !selectedDate && 'text-muted-foreground'
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {selectedDate ? (
                  format(selectedDate, "EEEE d 'de' MMMM, yyyy", { locale: es })
                ) : (
                  'Seleccionar fecha'
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => {
                  if (date) {
                    setSelectedDate(date)
                    setCalendarOpen(false)
                  }
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {/* Appointments Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Hora</TableHead>
              <TableHead>Paciente</TableHead>
              <TableHead>DNI</TableHead>
              <TableHead>Profesional</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : appointments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No hay turnos para la fecha seleccionada
                </TableCell>
              </TableRow>
            ) : (
              appointments
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((appointment) => (
                  <TableRow key={appointment.id}>
                    <TableCell className="font-mono font-medium">
                      {appointment.time}
                    </TableCell>
                    <TableCell>
                      {appointment.patient.lastName}, {appointment.patient.firstName}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{appointment.patient.dni}</Badge>
                    </TableCell>
                    <TableCell>
                      {appointment.doctor
                        ? `Dr. ${appointment.doctor.user.lastName}`
                        : appointment.nurse
                          ? `Enf. ${appointment.nurse.user.lastName}`
                          : '-'}
                    </TableCell>
                    <TableCell>{getStatusBadge(appointment.status)}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(appointment)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openDeleteDialog(appointment)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create Appointment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Nuevo Turno</DialogTitle>
            <DialogDescription>
              Complete los datos para crear un nuevo turno
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {/* Patient Search/Select */}
            <div className="space-y-2">
              <Label>Paciente *</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Buscar paciente por nombre o DNI..."
                  value={
                    formData.patientId
                      ? patients.find((p) => p.id === formData.patientId)
                        ? `${patients.find((p) => p.id === formData.patientId)?.lastName}, ${patients.find((p) => p.id === formData.patientId)?.firstName} (${patients.find((p) => p.id === formData.patientId)?.dni})`
                        : patientSearch
                      : patientSearch
                  }
                  onChange={(e) => {
                    setPatientSearch(e.target.value)
                    setFormData({ ...formData, patientId: '' })
                    setShowPatientDropdown(true)
                  }}
                  onFocus={() => setShowPatientDropdown(true)}
                  className="pl-9"
                />
                {showPatientDropdown && patientSearch && !formData.patientId && (
                  <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
                    <ScrollArea className="max-h-48">
                      {filteredPatients.length === 0 ? (
                        <div className="p-3 text-sm text-muted-foreground">
                          No se encontraron pacientes
                        </div>
                      ) : (
                        filteredPatients.slice(0, 20).map((patient) => (
                          <button
                            key={patient.id}
                            className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-left"
                            onClick={() => {
                              setFormData({ ...formData, patientId: patient.id })
                              setPatientSearch('')
                              setShowPatientDropdown(false)
                            }}
                          >
                            <span>
                              {patient.lastName}, {patient.firstName}
                            </span>
                            <span className="text-muted-foreground">({patient.dni})</span>
                          </button>
                        ))
                      )}
                    </ScrollArea>
                  </div>
                )}
              </div>
              {!formData.patientId && (
                <p className="text-xs text-destructive">Seleccione un paciente</p>
              )}
            </div>

            {/* Professional Type */}
            <div className="space-y-2">
              <Label>Tipo de Profesional *</Label>
              <Select
                value={formData.professionalType}
                onValueChange={(value: 'doctor' | 'nurse') =>
                  setFormData({ ...formData, professionalType: value, doctorId: '', nurseId: '' })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccionar tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="doctor">Médico</SelectItem>
                  <SelectItem value="nurse">Enfermero/a</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Doctor or Nurse Selection */}
            {formData.professionalType === 'doctor' ? (
              <div className="space-y-2">
                <Label>Médico *</Label>
                <Select
                  value={formData.doctorId}
                  onValueChange={(value) => setFormData({ ...formData, doctorId: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar médico" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors.map((doctor) => (
                      <SelectItem key={doctor.id} value={doctor.id}>
                        Dr. {doctor.user.lastName}, {doctor.user.name} - {doctor.specialty}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Enfermero/a *</Label>
                <Select
                  value={formData.nurseId}
                  onValueChange={(value) => setFormData({ ...formData, nurseId: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar enfermero/a" />
                  </SelectTrigger>
                  <SelectContent>
                    {nurses.map((nurse) => (
                      <SelectItem key={nurse.id} value={nurse.id}>
                        Enf. {nurse.user.lastName}, {nurse.user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Date */}
            <div className="space-y-2">
              <Label htmlFor="appointmentDate">Fecha *</Label>
              <Input
                id="appointmentDate"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>

            {/* Time */}
            <div className="space-y-2">
              <Label htmlFor="appointmentTime">Hora *</Label>
              <Input
                id="appointmentTime"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button
              onClick={handleCreate}
              disabled={saving || !formData.patientId || (formData.professionalType === 'doctor' ? !formData.doctorId : !formData.nurseId)}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Crear Turno
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Appointment Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Editar Turno</DialogTitle>
            <DialogDescription>
              Modifique los datos del turno
            </DialogDescription>
          </DialogHeader>
          {editingAppointment && (
            <div className="grid gap-4 py-4">
              {/* Patient Info (read-only) */}
              <div className="space-y-2">
                <Label>Paciente</Label>
                <div className="rounded-md border p-3 bg-muted/50">
                  <span className="font-medium">
                    {editingAppointment.patient.lastName}, {editingAppointment.patient.firstName}
                  </span>
                  <span className="ml-2 text-sm text-muted-foreground">
                    ({editingAppointment.patient.dni})
                  </span>
                </div>
              </div>

              {/* Professional Type */}
              <div className="space-y-2">
                <Label>Tipo de Profesional</Label>
                <Select
                  value={formData.professionalType}
                  onValueChange={(value: 'doctor' | 'nurse') =>
                    setFormData({ ...formData, professionalType: value, doctorId: '', nurseId: '' })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Seleccionar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="doctor">Médico</SelectItem>
                    <SelectItem value="nurse">Enfermero/a</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Doctor or Nurse Selection */}
              {formData.professionalType === 'doctor' ? (
                <div className="space-y-2">
                  <Label>Médico</Label>
                  <Select
                    value={formData.doctorId}
                    onValueChange={(value) => setFormData({ ...formData, doctorId: value })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Seleccionar médico" />
                    </SelectTrigger>
                    <SelectContent>
                      {doctors.map((doctor) => (
                        <SelectItem key={doctor.id} value={doctor.id}>
                          Dr. {doctor.user.lastName}, {doctor.user.name} - {doctor.specialty}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label>Enfermero/a</Label>
                  <Select
                    value={formData.nurseId}
                    onValueChange={(value) => setFormData({ ...formData, nurseId: value })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Seleccionar enfermero/a" />
                    </SelectTrigger>
                    <SelectContent>
                      {nurses.map((nurse) => (
                        <SelectItem key={nurse.id} value={nurse.id}>
                          Enf. {nurse.user.lastName}, {nurse.user.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Time */}
              <div className="space-y-2">
                <Label htmlFor="editTime">Hora</Label>
                <Input
                  id="editTime"
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                />
              </div>

              {/* Status */}
              <div className="space-y-2">
                <Label>Estado</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) =>
                    setFormData({ ...formData, status: value as AppointmentStatus })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(STATUS_CONFIG).map(([key, config]) => (
                      <SelectItem key={key} value={key}>
                        {config.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setEditDialogOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button onClick={handleEdit} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar Cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Eliminar Turno</DialogTitle>
            <DialogDescription>
              ¿Está seguro que desea eliminar el turno de{' '}
              <strong>
                {deletingAppointment?.patient.lastName}, {deletingAppointment?.patient.firstName}
              </strong>{' '}
              del <strong>{deletingAppointment?.date}</strong> a las{' '}
              <strong>{deletingAppointment?.time}</strong>?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
