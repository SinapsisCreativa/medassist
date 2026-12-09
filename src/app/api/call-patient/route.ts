import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/call-patient - Create a waiting room call
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { patientName, officeNumber } = body

    if (!patientName || !officeNumber) {
      return NextResponse.json(
        { error: 'patientName and officeNumber are required' },
        { status: 400 }
      )
    }

    const call = await db.waitingRoomCall.create({
      data: {
        patientName,
        officeNumber,
      },
    })

    return NextResponse.json(call, { status: 201 })
  } catch (error) {
    console.error('Error creating waiting room call:', error)
    return NextResponse.json(
      { error: 'Failed to create waiting room call' },
      { status: 500 }
    )
  }
}
