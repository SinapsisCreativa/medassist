import { requireRole } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

// GET /api/users - List all users, optionally filter by role
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const role = searchParams.get('role')

    const where = role ? { role } : {}

    const users = await db.user.findMany({
      where,
      include: {
        doctor: true,
        nurse: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    // Remove passwords from response
    const sanitized = users.map(({ password, ...user }) => user)

    return NextResponse.json(sanitized)
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    )
  }
}

// POST /api/users - Create a new user
export async function POST(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { email, password, name, lastName, role, active, specialty, licenseNumber, officeNumber } = body

    if (!email || !password || !name || !lastName || !role) {
      return NextResponse.json(
        { error: 'email, password, name, lastName, and role are required' },
        { status: 400 }
      )
    }

    const validRoles = ['ADMIN', 'OPERADOR', 'MEDICO', 'ENFERMERO']
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: `role must be one of: ${validRoles.join(', ')}` },
        { status: 400 }
      )
    }

    // Check if email already exists
    const existingUser = await db.user.findUnique({ where: { email } })
    if (existingUser) {
      return NextResponse.json(
        { error: 'A user with this email already exists' },
        { status: 409 }
      )
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    const user = await db.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        lastName,
        role,
        active: active !== undefined ? active : true,
        ...(role === 'MEDICO' && {
          doctor: {
            create: {
              specialty: specialty || 'General',
              licenseNumber: licenseNumber || '',
              officeNumber: officeNumber || '',
            },
          },
        }),
        ...(role === 'ENFERMERO' && {
          nurse: {
            create: {},
          },
        }),
      },
      include: {
        doctor: true,
        nurse: true,
      },
    })

    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword, { status: 201 })
  } catch (error) {
    console.error('Error creating user:', error)
    return NextResponse.json(
      { error: 'Failed to create user' },
      { status: 500 }
    )
  }
}

// PUT /api/users - Update a user
export async function PUT(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { id, email, password, name, lastName, role, active, specialty, licenseNumber, officeNumber } = body

    if (!id) {
      return NextResponse.json(
        { error: 'User id is required' },
        { status: 400 }
      )
    }

    const existingUser = await db.user.findUnique({ where: { id }, include: { doctor: true, nurse: true } })
    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const updateData: Record<string, unknown> = {}
    if (email !== undefined) updateData.email = email
    if (name !== undefined) updateData.name = name
    if (lastName !== undefined) updateData.lastName = lastName
    if (role !== undefined) updateData.role = role
    if (active !== undefined) updateData.active = active
    if (password) {
      updateData.password = await bcrypt.hash(password, 10)
    }

    // Update doctor info if provided and user is a MEDICO
    if (existingUser.role === 'MEDICO' && (specialty !== undefined || licenseNumber !== undefined || officeNumber !== undefined)) {
      const doctorUpdate: Record<string, unknown> = {}
      if (specialty !== undefined) doctorUpdate.specialty = specialty
      if (licenseNumber !== undefined) doctorUpdate.licenseNumber = licenseNumber
      if (officeNumber !== undefined) doctorUpdate.officeNumber = officeNumber

      if (existingUser.doctor) {
        await db.doctor.update({
          where: { userId: id },
          data: doctorUpdate,
        })
      }
    }

    const user = await db.user.update({
      where: { id },
      data: updateData,
      include: {
        doctor: true,
        nurse: true,
      },
    })

    const { password: _, ...userWithoutPassword } = user
    return NextResponse.json(userWithoutPassword)
  } catch (error) {
    console.error('Error updating user:', error)
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    )
  }
}

// DELETE /api/users?id=xxx - Delete a user
export async function DELETE(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'User id is required' },
        { status: 400 }
      )
    }

    const existingUser = await db.user.findUnique({ where: { id } })
    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    await db.user.delete({ where: { id } })

    return NextResponse.json({ message: 'User deleted successfully' })
  } catch (error) {
    console.error('Error deleting user:', error)
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    )
  }
}
