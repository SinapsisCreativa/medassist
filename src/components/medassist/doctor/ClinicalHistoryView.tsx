'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@/lib/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Search, ArrowLeft, FileText, User, Stethoscope } from 'lucide-react'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'
import { toast } from 'sonner'

interface Patient {
  id: string
  firstName: string
  lastName: string
  dni: string
  dateOfBirth: string
  medicalCoverage: string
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

interface Doctor {
  id: string
  specialty: string
  user: {
    name: string
    lastName: string
  }
}

export default function ClinicalHistoryView() {
  const { setCurrentView } = useAppStore()

  // Search state
  const [searchQuery, setSearchQuery] = useState('')
  const [patients, setPatients] = useState<Patient[]>([])
  const [searching, setSearching] = useState(false)

  // Filter state
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [selectedDoctorLastName, setSelectedDoctorLastName] = useState<string>('all')
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('all')

  // Clinical history state
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null)
  const [clinicalHistory, setClinicalHistory] = useState<ClinicalHistory | null>(null)
  const [loadingHistory, setLoadingHistory] = useState(false)

  // Load doctors list for filter
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await fetch('/api/doctors')
        if (res.ok) {
          const data = await res.json()
          setDoctors(data)
        }
      } catch (error) {
        console.error('Error fetching doctors:', error)
      }
    }
    fetchDoctors()
  }, [])

  // Get unique specialties
  const specialties = Array.from(new Set(doctors.map(d => d.specialty).filter(Boolean)))

  // Search patients
  const handleSearch = useCallback(async () => {
    if (!searchQuery.trim()) {
      setPatients([])
      return
    }

    setSearching(true)
    try {
      const res = await fetch(`/api/patients?search=${encodeURIComponent(searchQuery.trim())}`)
      if (res.ok) {
        const data = await res.json()
        setPatients(data)
      }
    } catch (error) {
      console.error('Error searching patients:', error)
      toast.error('Error al buscar pacientes')
    } finally {
      setSearching(false)
    }
  }, [searchQuery])

  // Search on Enter key
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  // Load clinical history for selected patient
  const handleSelectPatient = async (patient: Patient) => {
    setSelectedPatient(patient)
    setLoadingHistory(true)
    try {
      const res = await fetch(`/api/clinical-history?patientId=${patient.id}`)
      if (res.ok) {
        const data = await res.json()
        setClinicalHistory(data)
      } else {
        setClinicalHistory(null)
        toast.info('No se encontró historia clínica para este paciente')
      }
    } catch (error) {
      console.error('Error fetching clinical history:', error)
      toast.error('Error al cargar la historia clínica')
    } finally {
      setLoadingHistory(false)
    }
  }

  // Go back to search
  const handleBack = () => {
    setSelectedPatient(null)
    setClinicalHistory(null)
  }

  // Filter clinical history entries
  const filteredEntries = clinicalHistory?.entries.filter(entry => {
    if (selectedDoctorLastName !== 'all' && entry.doctorLastName !== selectedDoctorLastName) {
      return false
    }
    if (selectedSpecialty !== 'all' && entry.specialty !== selectedSpecialty) {
      return false
    }
    return true
  }) || []

  // Clinical History Detail View
  if (selectedPatient) {
    return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Historia Clínica
            </h2>
            <p className="text-muted-foreground">
              {selectedPatient.firstName} {selectedPatient.lastName} — DNI: {selectedPatient.dni}
            </p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Filtrar entradas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <Select
                  value={selectedDoctorLastName}
                  onValueChange={setSelectedDoctorLastName}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los médicos</SelectItem>
                    {Array.from(new Set(
                      clinicalHistory?.entries
                        .map(e => e.doctorLastName)
                        .filter(Boolean) || []
                    )).map(lastName => (
                      <SelectItem key={lastName} value={lastName}>
                        Dr. {lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-muted-foreground" />
                <Select
                  value={selectedSpecialty}
                  onValueChange={setSelectedSpecialty}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Especialidad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las especialidades</SelectItem>
                    {Array.from(new Set(
                      clinicalHistory?.entries
                        .map(e => e.specialty)
                        .filter(Boolean) || []
                    )).map(specialty => (
                      <SelectItem key={specialty} value={specialty}>
                        {specialty}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Clinical History Entries */}
        {loadingHistory ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : filteredEntries.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <FileText className="mb-3 h-12 w-12 opacity-40" />
              <p className="text-lg font-medium">Sin registros</p>
              <p className="text-sm">No se encontraron entradas con los filtros seleccionados</p>
            </CardContent>
          </Card>
        ) : (
          <ScrollArea className="max-h-[600px]">
            <div className="space-y-3">
              {filteredEntries.map(entry => (
                <Card key={entry.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="secondary" className="capitalize shrink-0">
                            {entry.specialty}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            Dr. {entry.doctorLastName}
                          </span>
                        </div>
                        <p className="text-sm text-foreground whitespace-pre-wrap break-words">
                          {entry.notes}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-medium">
                          {format(new Date(entry.date), "d/M/yyyy", { locale: es })}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {entry.time}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>
    )
  }

  // Search View
  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => setCurrentView('dashboard')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-xl font-bold text-foreground">
            Historia Clínica
          </h2>
          <p className="text-muted-foreground">
            Buscar paciente por nombre o DNI
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre o DNI..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                className="pl-9"
              />
            </div>
            <Button onClick={handleSearch} disabled={searching}>
              {searching ? 'Buscando...' : 'Buscar'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      {patients.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Resultados ({patients.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="max-h-96">
              <div className="divide-y">
                {patients.map(patient => (
                  <button
                    key={patient.id}
                    onClick={() => handleSelectPatient(patient)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                      <User className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground">
                        {patient.firstName} {patient.lastName}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        DNI: {patient.dni}
                      </p>
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {patient.medicalCoverage || 'Sin cobertura'}
                    </Badge>
                  </button>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {searchQuery && !searching && patients.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Search className="mb-3 h-12 w-12 opacity-40" />
            <p className="text-lg font-medium">Sin resultados</p>
            <p className="text-sm">No se encontraron pacientes con ese criterio</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
