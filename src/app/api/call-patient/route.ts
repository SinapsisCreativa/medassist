import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireRole, forbidden } from '@/lib/api-access'

// Persist the call and appointment state together, without a dedicated socket server.
export async function POST(request: NextRequest) {
  try {
    const access = await requireRole(['MEDICO'])
    if (!access.ok) return access.response
    const { appointmentId } = await request.json()
    if (typeof appointmentId !== 'string') return NextResponse.json({ error: 'Turno requerido' }, { status: 400 })
    const doctor = access.user.doctor!
    const appointment = await db.appointment.findUnique({ where: { id: appointmentId }, include: { patient: true } })
    if (!appointment || appointment.doctorId !== doctor.id) return forbidden()
    if (!doctor.officeNumber || !['PENDING', 'CALLED'].includes(appointment.status)) {
      return NextResponse.json({ error: 'No se puede llamar este turno' }, { status: 409 })
    }
    const call = await db.$transaction(async (tx) => {
      const updated = await tx.appointment.updateMany({
        where: { id: appointmentId, doctorId: doctor.id, status: { in: ['PENDING', 'CALLED'] } },
        data: { status: 'CALLED' },
      })
      if (updated.count !== 1) return null
      return tx.waitingRoomCall.create({
        data: {
          patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
          officeNumber: doctor.officeNumber,
        },
      })
    })
    return call ? NextResponse.json(call, { status: 201 }) : NextResponse.json({ error: 'El turno cambió' }, { status: 409 })
  } catch {
    return NextResponse.json({ error: 'No se pudo registrar el llamado' }, { status: 500 })
  }
}
