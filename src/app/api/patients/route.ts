import { requireRole } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/patients - List all patients, optionally search by name/dni
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search')
    const dni = searchParams.get('dni')

    const where: Record<string, unknown> = {}

    if (dni) {
      where.dni = { contains: dni }
    } else if (search) {
      where.OR = [
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { dni: { contains: search, mode: 'insensitive' } },
      ]
    }

    const patients = await db.patient.findMany({
      where,
      include: {
        clinicalHistory: true,
      },
      orderBy: { lastName: 'asc' },
    })

    return NextResponse.json(patients)
  } catch (error) {
    console.error('Error fetching patients:', error)
    return NextResponse.json(
      { error: 'Failed to fetch patients' },
      { status: 500 }
    )
  }
}

// POST /api/patients - Create a new patient
export async function POST(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { firstName, lastName, dateOfBirth, sex, address, dni, medicalCoverage, phone, email } = body

    if (!firstName || !lastName || !dateOfBirth || !sex || !dni) {
      return NextResponse.json(
        { error: 'firstName, lastName, dateOfBirth, sex, and dni are required' },
        { status: 400 }
      )
    }

    // Check if dni already exists
    const existingPatient = await db.patient.findUnique({ where: { dni } })
    if (existingPatient) {
      return NextResponse.json(
        { error: 'A patient with this DNI already exists' },
        { status: 409 }
      )
    }

    const patient = await db.patient.create({
      data: {
        firstName,
        lastName,
        dateOfBirth: new Date(dateOfBirth),
        sex,
        address: address || '',
        dni,
        medicalCoverage: medicalCoverage || '',
        phone: phone || '',
        email: email || '',
        clinicalHistory: {
          create: {},
        },
      },
      include: {
        clinicalHistory: true,
      },
    })

    return NextResponse.json(patient, { status: 201 })
  } catch (error) {
    console.error('Error creating patient:', error)
    return NextResponse.json(
      { error: 'Failed to create patient' },
      { status: 500 }
    )
  }
}

// PUT /api/patients - Update a patient
export async function PUT(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { id, firstName, lastName, dateOfBirth, sex, address, dni, medicalCoverage, phone, email } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Patient id is required' },
        { status: 400 }
      )
    }

    const existingPatient = await db.patient.findUnique({ where: { id } })
    if (!existingPatient) {
      return NextResponse.json(
        { error: 'Patient not found' },
        { status: 404 }
      )
    }

    const updateData: Record<string, unknown> = {}
    if (firstName !== undefined) updateData.firstName = firstName
    if (lastName !== undefined) updateData.lastName = lastName
    if (dateOfBirth !== undefined) updateData.dateOfBirth = new Date(dateOfBirth)
    if (sex !== undefined) updateData.sex = sex
    if (address !== undefined) updateData.address = address
    if (dni !== undefined) updateData.dni = dni
    if (medicalCoverage !== undefined) updateData.medicalCoverage = medicalCoverage
    if (phone !== undefined) updateData.phone = phone
    if (email !== undefined) updateData.email = email

    const patient = await db.patient.update({
      where: { id },
      data: updateData,
      include: {
        clinicalHistory: true,
      },
    })

    return NextResponse.json(patient)
  } catch (error) {
    console.error('Error updating patient:', error)
    return NextResponse.json(
      { error: 'Failed to update patient' },
      { status: 500 }
    )
  }
}

// DELETE /api/patients?id=xxx - Delete a patient
export async function DELETE(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Patient id is required' },
        { status: 400 }
      )
    }

    const existingPatient = await db.patient.findUnique({ where: { id } })
    if (!existingPatient) {
      return NextResponse.json(
        { error: 'Patient not found' },
        { status: 404 }
      )
    }

    await db.patient.delete({ where: { id } })

    return NextResponse.json({ message: 'Patient deleted successfully' })
  } catch (error) {
    console.error('Error deleting patient:', error)
    return NextResponse.json(
      { error: 'Failed to delete patient' },
      { status: 500 }
    )
  }
}
