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
import { ScrollArea } from '@/components/ui/scroll-area'
import { Search, Plus, Pencil, Trash2, Loader2 } from 'lucide-react'
import { differenceInYears, parseISO, format } from 'date-fns'
import { toast } from 'sonner'

interface Patient {
  id: string
  firstName: string
  lastName: string
  dateOfBirth: string
  sex: string
  address: string
  dni: string
  medicalCoverage: string
  phone: string
  email: string
  createdAt: string
  updatedAt: string
}

interface PatientFormData {
  firstName: string
  lastName: string
  dateOfBirth: string
  sex: string
  address: string
  dni: string
  medicalCoverage: string
  phone: string
  email: string
}

const emptyForm: PatientFormData = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  sex: '',
  address: '',
  dni: '',
  medicalCoverage: '',
  phone: '',
  email: '',
}

export default function PatientManagement() {
  const [patients, setPatients] = useState<Patient[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null)
  const [deletingPatient, setDeletingPatient] = useState<Patient | null>(null)
  const [formData, setFormData] = useState<PatientFormData>(emptyForm)
  const [saving, setSaving] = useState(false)

  const fetchPatients = useCallback(async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/patients')
      if (!res.ok) throw new Error('Error fetching patients')
      const data = await res.json()
      setPatients(Array.isArray(data) ? data : [])
    } catch {
      toast.error('Error al cargar pacientes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchPatients()
  }, [fetchPatients])

  const filteredPatients = patients.filter((p) => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      p.firstName.toLowerCase().includes(term) ||
      p.lastName.toLowerCase().includes(term) ||
      p.dni.toLowerCase().includes(term)
    )
  })

  function calculateAge(dateOfBirth: string): number {
    try {
      return differenceInYears(new Date(), parseISO(dateOfBirth))
    } catch {
      return 0
    }
  }

  function openCreateDialog() {
    setEditingPatient(null)
    setFormData(emptyForm)
    setDialogOpen(true)
  }

  function openEditDialog(patient: Patient) {
    setEditingPatient(patient)
    setFormData({
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: format(parseISO(patient.dateOfBirth), 'yyyy-MM-dd'),
      sex: patient.sex,
      address: patient.address,
      dni: patient.dni,
      medicalCoverage: patient.medicalCoverage,
      phone: patient.phone,
      email: patient.email,
    })
    setDialogOpen(true)
  }

  function openDeleteDialog(patient: Patient) {
    setDeletingPatient(patient)
    setDeleteDialogOpen(true)
  }

  async function handleSave() {
    if (!formData.firstName || !formData.lastName || !formData.dateOfBirth || !formData.sex || !formData.dni) {
      toast.error('Complete todos los campos obligatorios')
      return
    }

    try {
      setSaving(true)
      if (editingPatient) {
        const res = await fetch('/api/patients', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: editingPatient.id, ...formData }),
        })
        if (!res.ok) {
          const error = await res.json()
          throw new Error(error.error || 'Error updating patient')
        }
        toast.success('Paciente actualizado correctamente')
      } else {
        const res = await fetch('/api/patients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
        if (!res.ok) {
          const error = await res.json()
          throw new Error(error.error || 'Error creating patient')
        }
        toast.success('Paciente creado correctamente')
      }
      setDialogOpen(false)
      fetchPatients()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al guardar paciente')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deletingPatient) return
    try {
      setSaving(true)
      const res = await fetch(`/api/patients?id=${deletingPatient.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const error = await res.json()
        throw new Error(error.error || 'Error deleting patient')
      }
      toast.success('Paciente eliminado correctamente')
      setDeleteDialogOpen(false)
      setDeletingPatient(null)
      fetchPatients()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al eliminar paciente')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Pacientes</h2>
          <p className="text-muted-foreground">Gestión de pacientes del sistema</p>
        </div>
        <Button onClick={openCreateDialog} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Paciente
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Buscar por nombre o DNI..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">ID</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Apellido</TableHead>
              <TableHead>DNI</TableHead>
              <TableHead>Edad</TableHead>
              <TableHead>Sexo</TableHead>
              <TableHead>Cobertura Médica</TableHead>
              <TableHead>Celular</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={10} className="h-24 text-center">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : filteredPatients.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="h-24 text-center text-muted-foreground">
                  No se encontraron pacientes
                </TableCell>
              </TableRow>
            ) : (
              filteredPatients.map((patient) => (
                <TableRow key={patient.id}>
                  <TableCell className="font-mono text-xs">
                    {patient.id.slice(-6)}
                  </TableCell>
                  <TableCell>{patient.firstName}</TableCell>
                  <TableCell>{patient.lastName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{patient.dni}</Badge>
                  </TableCell>
                  <TableCell>{calculateAge(patient.dateOfBirth)}</TableCell>
                  <TableCell>{patient.sex === 'M' ? 'Masculino' : patient.sex === 'F' ? 'Femenino' : patient.sex}</TableCell>
                  <TableCell>{patient.medicalCoverage || '-'}</TableCell>
                  <TableCell>{patient.phone || '-'}</TableCell>
                  <TableCell className="max-w-[150px] truncate">{patient.email || '-'}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(patient)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openDeleteDialog(patient)}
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

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>
              {editingPatient ? 'Editar Paciente' : 'Nuevo Paciente'}
            </DialogTitle>
            <DialogDescription>
              {editingPatient
                ? 'Modifique los datos del paciente'
                : 'Complete los datos para registrar un nuevo paciente'}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <div className="grid gap-4 px-1 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="firstName">Nombre *</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    placeholder="Nombre"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Apellido *</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    placeholder="Apellido"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Fecha de nacimiento *</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sex">Sexo *</Label>
                  <Select
                    value={formData.sex}
                    onValueChange={(value) => setFormData({ ...formData, sex: value })}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Seleccionar" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="M">Masculino</SelectItem>
                      <SelectItem value="F">Femenino</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {formData.dateOfBirth && (
                <div className="text-sm text-muted-foreground">
                  Edad: {calculateAge(formData.dateOfBirth)} años
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="dni">DNI *</Label>
                <Input
                  id="dni"
                  value={formData.dni}
                  onChange={(e) => setFormData({ ...formData, dni: e.target.value })}
                  placeholder="DNI"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Dirección</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Dirección"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="medicalCoverage">Cobertura Médica</Label>
                <Input
                  id="medicalCoverage"
                  value={formData.medicalCoverage}
                  onChange={(e) => setFormData({ ...formData, medicalCoverage: e.target.value })}
                  placeholder="Ej: OSDE, Swiss Medical, etc."
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Celular</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="Celular"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="Email"
                  />
                </div>
              </div>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} disabled={saving} className="bg-emerald-600 hover:bg-emerald-700">
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingPatient ? 'Guardar Cambios' : 'Crear Paciente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Eliminar Paciente</DialogTitle>
            <DialogDescription>
              ¿Está seguro que desea eliminar al paciente{' '}
              <strong>
                {deletingPatient?.firstName} {deletingPatient?.lastName}
              </strong>
              ? Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={saving}>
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
