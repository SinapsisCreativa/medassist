'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ArrowLeft, Save, User, FileText, Stethoscope, CalendarDays } from 'lucide-react'
import { format, differenceInYears } from 'date-fns'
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
}

interface ClinicalHistoryEntry {
  id: string
  notes: string
  date: string
  time: string
  specialty: string
  doctorLastName: string
  createdAt: string
}

interface ClinicalHistory {
  id: string
  patient: {
    id: string
    firstName: string
    lastName: string
    dni: string
  }
  entries: ClinicalHistoryEntry[]
}

interface PatientInfo {
  id: string
  firstName: string
  lastName: string
  dni: string
  dateOfBirth: string
  medicalCoverage: string
  phone: string
  email: string
}

export default function ConsultationView() {
  const { user, setCurrentView } = useAppStore()
  const [appointment, setAppointment] = useState<Appointment | null>(null)
  const [patientInfo, setPatientInfo] = useState<PatientInfo | null>(null)
  const [clinicalHistory, setClinicalHistory] = useState<ClinicalHistory | null>(null)
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Load appointment data from sessionStorage
  useEffect(() => {
    const stored = sessionStorage.getItem('selectedAppointment')
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Appointment
        setAppointment(parsed)
      } catch {
        console.error('Error parsing stored appointment')
        setCurrentView('agenda')
      }
    } else {
      setCurrentView('agenda')
    }
  }, [setCurrentView])

  // Load patient info and clinical history
  useEffect(() => {
    if (!appointment?.patientId) return

    const fetchData = async () => {
      try {
        // Fetch patient details
        const patientRes = await fetch(`/api/patients?search=${appointment.patient.dni}`)
        if (patientRes.ok) {
          const patients = await patientRes.json()
          const found = patients.find((p: PatientInfo) => p.id === appointment.patientId)
          if (found) {
            setPatientInfo(found)
          }
        }

        // Fetch clinical history
        const historyRes = await fetch(`/api/clinical-history?patientId=${appointment.patientId}`)
        if (historyRes.ok) {
          const data = await historyRes.json()
          setClinicalHistory(data)
        }
      } catch (error) {
        console.error('Error fetching data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [appointment])

  // Calculate patient age
  const patientAge = patientInfo?.dateOfBirth
    ? differenceInYears(new Date(), new Date(patientInfo.dateOfBirth))
    : null

  // Handle finalizing the consultation
  const handleFinalize = async () => {
    if (!appointment || !notes.trim()) {
      toast.error('Debe escribir una reseña antes de finalizar')
      return
    }

    if (!user?.specialty || !user?.lastName) {
      toast.error('Información del médico incompleta')
      return
    }

    setSubmitting(true)
    try {
      // 1. POST clinical history entry
      const historyRes = await fetch('/api/clinical-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId: appointment.patientId,
          notes: notes.trim(),
          specialty: user.specialty,
          doctorLastName: user.lastName,
        }),
      })

      if (!historyRes.ok) {
        throw new Error('Error saving clinical history')
      }

      // 2. Update appointment status to COMPLETED
      const appointmentRes = await fetch('/api/appointments', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: appointment.id,
          status: 'COMPLETED',
        }),
      })

      if (!appointmentRes.ok) {
        throw new Error('Error updating appointment')
      }

      // 3. Success
      toast.success('Atención finalizada correctamente')

      // 4. Navigate back to agenda
      sessionStorage.removeItem('selectedAppointment')
      setCurrentView('agenda')
    } catch (error) {
      console.error('Error finalizing consultation:', error)
      toast.error('Error al finalizar la atención')
    } finally {
      setSubmitting(false)
    }
  }

  // Handle back
  const handleBack = () => {
    sessionStorage.removeItem('selectedAppointment')
    setCurrentView('agenda')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    )
  }

  if (!appointment) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
        <p className="text-lg font-medium">No se encontró la consulta</p>
        <Button variant="outline" onClick={handleBack} className="mt-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a la agenda
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-xl font-bold text-foreground">Consulta</h2>
            <p className="text-sm text-muted-foreground">
              {format(new Date(), "EEEE d 'de' MMMM, yyyy", { locale: es })}
            </p>
          </div>
        </div>
        <Badge variant="outline" className="capitalize">
          {user?.specialty}
        </Badge>
      </div>

      {/* Patient Info Card */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <User className="h-4 w-4" />
            Información del Paciente
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Nombre</p>
              <p className="font-medium text-foreground">
                {appointment.patient.firstName} {appointment.patient.lastName}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">DNI</p>
              <p className="font-medium text-foreground">{appointment.patient.dni}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Edad</p>
              <p className="font-medium text-foreground">
                {patientAge !== null ? `${patientAge} años` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Cobertura</p>
              <p className="font-medium text-foreground">
                {patientInfo?.medicalCoverage || 'Sin cobertura'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Existing Clinical History */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <FileText className="h-4 w-4" />
            Historia Clínica Prevía
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!clinicalHistory || clinicalHistory.entries.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No hay entradas previas en la historia clínica
            </p>
          ) : (
            <ScrollArea className="max-h-64">
              <div className="space-y-3">
                {clinicalHistory.entries.map(entry => (
                  <div
                    key={entry.id}
                    className="rounded-lg border p-3"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <Badge variant="secondary" className="capitalize text-xs">
                        {entry.specialty}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        Dr. {entry.doctorLastName}
                      </span>
                      <span className="text-xs text-muted-foreground ml-auto">
                        {format(new Date(entry.date), "d/M/yyyy")} — {entry.time}
                      </span>
                    </div>
                    <p className="text-sm text-foreground whitespace-pre-wrap">
                      {entry.notes}
                    </p>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* New Entry */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Stethoscope className="h-4 w-4" />
            Nueva Reseña
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Escriba la reseña clínica del paciente..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[150px] resize-y"
          />
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Médico: Dr. {user?.lastName} — {user?.specialty}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleBack} disabled={submitting}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver
              </Button>
              <Button
                onClick={handleFinalize}
                disabled={submitting || !notes.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {submitting ? (
                  <>
                    <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Guardando...
                  </>
                ) : (
                  <>
                    <Save className="mr-2 h-4 w-4" />
                    Finalizar Atención
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
