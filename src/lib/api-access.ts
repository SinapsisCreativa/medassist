import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'
import { authOptions } from '@/lib/auth'
import { db } from '@/lib/db'

export const ALL_ROLES = ['ADMIN', 'OPERADOR', 'MEDICO', 'ENFERMERO'] as const
export type Role = typeof ALL_ROLES[number]
export function forbidden() {
  return NextResponse.json({ error: 'Acceso denegado' }, { status: 403 })
}

export async function requireRole(roles: readonly Role[] = ALL_ROLES) {
  const session = await getServerSession(authOptions)
  const id = (session?.user as { id?: string } | undefined)?.id
  if (!id) return { ok: false as const, response: NextResponse.json({ error: 'No autenticado' }, { status: 401 }) }
  const user = await db.user.findUnique({
    where: { id },
    select: {
      id: true, role: true, active: true, lastName: true,
      doctor: { select: { id: true, specialty: true, officeNumber: true } },
      nurse: { select: { id: true } },
    },
  })
  if (!user?.active || !roles.includes(user.role as Role)) return { ok: false as const, response: forbidden() }
  if ((user.role === 'MEDICO' && !user.doctor) || (user.role === 'ENFERMERO' && !user.nurse)) {
    return { ok: false as const, response: forbidden() }
  }
  return { ok: true as const, user }
}
