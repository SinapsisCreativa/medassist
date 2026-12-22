import { NextResponse } from 'next/server'

// Database initialization is performed offline by scripts/bootstrap-admin.cjs.
export async function POST() {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}
