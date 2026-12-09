'use client'

import { useEffect, useRef } from 'react'
import { SessionProvider as NextAuthSessionProvider, useSession } from 'next-auth/react'
import { useAppStore, type AuthUser } from '@/lib/store'

function SessionSync({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const setUser = useAppStore((s) => s.setUser)
  const lastSyncRef = useRef<string>('')

  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      // Only sync if session data actually changed
      const sessionKey = JSON.stringify(session)
      if (lastSyncRef.current === sessionKey) return
      lastSyncRef.current = sessionKey

      const userData: AuthUser = {
        id: (session.user as any).id ?? '',
        email: session.user.email ?? '',
        name: session.user.name ?? '',
        lastName: (session.user as any).lastName ?? '',
        role: (session.user as any).role ?? 'OPERADOR',
        doctorId: (session.user as any).doctorId ?? null,
        nurseId: (session.user as any).nurseId ?? null,
        specialty: (session.user as any).specialty ?? null,
        officeNumber: (session.user as any).officeNumber ?? null,
      }
      setUser(userData)
    } else if (status === 'unauthenticated') {
      if (lastSyncRef.current === 'unauthenticated') return
      lastSyncRef.current = 'unauthenticated'
      setUser(null)
    }
  }, [session, status, setUser])

  return <>{children}</>
}

export default function SessionProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextAuthSessionProvider refetchInterval={0} refetchOnWindowFocus={false}>
      <SessionSync>{children}</SessionSync>
    </NextAuthSessionProvider>
  )
}
