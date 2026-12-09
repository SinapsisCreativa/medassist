'use client'

import { useEffect, useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { Badge } from '@/components/ui/badge'
import { Plus, Pencil, Trash2, Loader2, Clock, Stethoscope } from 'lucide-react'
import { toast } from 'sonner'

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

interface Schedule {
  id: string
  doctorId: string
  dayOfWeek: number
  startTime: string
  endTime: string
  doctor: {
    user: {
      name: string
      lastName: string
    }
  }
}

interface ScheduleFormData {
  dayOfWeek: number
  startTime: string
  endTime: string
}

const DAY_NAMES: Record<number, string> = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miércoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sábado',
}

const WORK_DAYS = [1, 2, 3, 4, 5, 6] // Monday to Saturday

const emptyForm: ScheduleFormData = {
  dayOfWeek: 1,
  startTime: '08:00',
  endTime: '16:00',
}

export default function AgendaManagement() {
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [nurses, setNurses] = useState<Nurse[]>([])
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [selectedProfessionalId, setSelectedProfessionalId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null)
  const [deletingSchedule, setDeletingSchedule] = useState<Schedule | null>(null)
  const [formData, setFormData] = useState<ScheduleFormData>(emptyForm)
  const [saving, setSaving] = useState(false)

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await fetch('/api/doctors')
      if (!res.ok) throw new Error('Error fetching doctors')
      const data = await res.json()
      setDoctors(Array.isArray(data) ? data : [])
      if (data.length > 0) {
        setSelectedProfessionalId((prev) => prev || `doctor:${data[0].id}`)
      }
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

  const fetchSchedules = useCallback(async () => {
    if (!selectedProfessionalId || selectedProfessionalId.startsWith('nurse:')) return
    const doctorId = selectedProfessionalId.replace('doctor:', '')
    try {
      setLoading(true)
      const res = await fetch(`/api/schedules?doctorId=${doctorId}`)
      if (!res.ok) throw new Error('Error fetching schedules')
      const data = await res.json()
      setSchedules(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Error al cargar horarios')
    } finally {
      setLoading(false)
    }
  }, [selectedProfessionalId])

  useEffect(() => {
    fetchDoctors()
    fetchNurses()
  }, [fetchDoctors, fetchNurses])

  useEffect(() => {
    if (selectedProfessionalId) {
      fetchSchedules()
    }
  }, [selectedProfessionalId, fetchSchedules])

  // Helpers for composite professional key
  function professionalKey(type: 'doctor' | 'nurse', id: string) {
    return `${type}:${id}`
  }

  const isNurseSelected = selectedProfessionalId.startsWith('nurse:')
  const selectedDoctorId = isNurseSelected ? '' : selectedProfessionalId.replace('doctor:', '')
  const selectedNurseId = isNurseSelected ? selectedProfessionalId.replace('nurse:', '') : ''
  const selectedDoctor = doctors.find((d) => d.id === selectedDoctorId)
  const selectedNurse = nurses.find((n) => n.id === selectedNurseId)

  function getSchedulesForDay(dayOfWeek: number): Schedule[] {
    return schedules
      .filter((s) => s.dayOfWeek === dayOfWeek)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
  }

  function openCreateDialog(dayOfWeek?: number) {
    setEditingSchedule(null)
    setFormData({
      ...emptyForm,
      dayOfWeek: dayOfWeek ?? 1,
    })
    setDialogOpen(true)
  }

  function openEditDialog(schedule: Schedule) {
    setEditingSchedule(schedule)
    setFormData({
      dayOfWeek: schedule.dayOfWeek,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
    })
    setDialogOpen(true)
  }

  function openDeleteDialog(schedule: Schedule) {
    setDeletingSchedule(schedule)
    setDeleteDialogOpen(true)
  }

  async function handleSave() {
    if (!selectedDoctorId || isNurseSelected || !formData.startTime || !formData.endTime) {
      toast.error('Complete todos los campos')
      return
    }

    if (formData.startTime >= formData.endTime) {
      toast.error('La hora de inicio debe ser anterior a la hora de fin')
      return
    }

    try {
      setSaving(true)
      if (editingSchedule) {
        const res = await fetch('/api/schedules', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingSchedule.id,
            doctorId: selectedDoctorId,
            ...formData,
          }),
        })
        if (!res.ok) {
          const error = await res.json()
          throw new Error(error.error || 'Error updating schedule')
        }
        toast.success('Horario actualizado correctamente')
      } else {
        const res = await fetch('/api/schedules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            doctorId: selectedDoctorId,
            ...formData,
          }),
        })
        if (!res.ok) {
          const error = await res.json()
          throw new Error(error.error || 'Error creating schedule')
        }
        toast.success('Horario creado correctamente')
      }
      setDialogOpen(false)
      fetchSchedules()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar horario')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deletingSchedule) return
    try {
      setSaving(true)
      const res = await fetch(`/api/schedules?id=${deletingSchedule.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Error deleting schedule')
      }
      toast.success('Horario eliminado correctamente')
      setDeleteDialogOpen(false)
      setDeletingSchedule(null)
      fetchSchedules()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al eliminar horario')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Agenda Médica</h2>
          <p className="text-muted-foreground">Gestión de horarios de atención</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedProfessionalId} onValueChange={setSelectedProfessionalId}>
            <SelectTrigger className="w-[280px]">
              <SelectValue placeholder="Seleccionar profesional" />
            </SelectTrigger>
            <SelectContent>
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
          <Button
            onClick={() => openCreateDialog()}
            className="bg-emerald-600 hover:bg-emerald-700"
            disabled={!selectedDoctorId || isNurseSelected}
          >
            <Plus className="mr-2 h-4 w-4" />
            Agregar Horario
          </Button>
        </div>
      </div>

      {/* Professional info */}
      {selectedDoctor && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Clock className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">
                  Dr. {selectedDoctor.user.lastName}, {selectedDoctor.user.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  {selectedDoctor.specialty} | Consultorio: {selectedDoctor.officeNumber}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
      {selectedNurse && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                <Stethoscope className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">
                  Enf. {selectedNurse.user.lastName}, {selectedNurse.user.name}
                </h3>
                <p className="text-sm text-muted-foreground">
                  Enfermero/a
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Nurse - no schedule management */}
      {isNurseSelected && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Stethoscope className="h-12 w-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground text-sm">
                Los enfermeros no gestionan agenda de horarios desde esta sección.
              </p>
              <p className="text-muted-foreground text-xs mt-1">
                Para asignar turnos con enfermeros, utilice la sección de Turnos.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Weekly Schedule Grid */}
      {isNurseSelected ? null : loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WORK_DAYS.map((day) => {
            const daySchedules = getSchedulesForDay(day)
            return (
              <Card key={day} className="relative">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{DAY_NAMES[day]}</CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => openCreateDialog(day)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {daySchedules.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Sin horarios</p>
                  ) : (
                    <div className="space-y-2">
                      {daySchedules.map((schedule) => (
                        <div
                          key={schedule.id}
                          className="flex items-center justify-between rounded-lg border p-2"
                        >
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <Badge variant="secondary" className="font-mono">
                              {schedule.startTime} - {schedule.endTime}
                            </Badge>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => openEditDialog(schedule)}
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:text-destructive"
                              onClick={() => openDeleteDialog(schedule)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {editingSchedule ? 'Editar Horario' : 'Nuevo Horario'}
            </DialogTitle>
            <DialogDescription>
              {editingSchedule
                ? 'Modifique el horario de atención'
                : 'Configure un nuevo horario de atención'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="dayOfWeek">Día *</Label>
              <Select
                value={String(formData.dayOfWeek)}
                onValueChange={(value) =>
                  setFormData({ ...formData, dayOfWeek: parseInt(value) })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Seleccionar día" />
                </SelectTrigger>
                <SelectContent>
                  {WORK_DAYS.map((day) => (
                    <SelectItem key={day} value={String(day)}>
                      {DAY_NAMES[day]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startTime">Hora inicio *</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={formData.startTime}
                  onChange={(e) =>
                    setFormData({ ...formData, startTime: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endTime">Hora fin *</Label>
                <Input
                  id="endTime"
                  type="time"
                  value={formData.endTime}
                  onChange={(e) =>
                    setFormData({ ...formData, endTime: e.target.value })
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingSchedule ? 'Guardar Cambios' : 'Crear Horario'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Eliminar Horario</DialogTitle>
            <DialogDescription>
              ¿Está seguro que desea eliminar el horario del{' '}
              <strong>{DAY_NAMES[deletingSchedule?.dayOfWeek ?? 1]}</strong> de{' '}
              <strong>{deletingSchedule?.startTime}</strong> a{' '}
              <strong>{deletingSchedule?.endTime}</strong>?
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
