'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { Stethoscope, Loader2, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { useAppStore, type AuthUser } from '@/lib/store'

export default function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const setUser = useAppStore((s) => s.setUser)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsLoading(true)

    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        setError('Credenciales inválidas. Por favor, intente de nuevo.')
        return
      }

      if (result?.ok) {
        // Fetch session to populate the store
        const res = await fetch('/api/auth/session')
        const session = await res.json()

        if (session?.user) {
          const userData: AuthUser = {
            id: session.user.id,
            email: session.user.email,
            name: session.user.name ?? '',
            lastName: session.user.lastName ?? '',
            role: session.user.role,
            doctorId: session.user.doctorId ?? null,
            nurseId: session.user.nurseId ?? null,
            specialty: session.user.specialty ?? null,
            officeNumber: session.user.officeNumber ?? null,
          }
          setUser(userData)
        }
      }
    } catch {
      setError('Error de conexión. Por favor, intente más tarde.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-teal-50 p-4">
      <div className="w-full max-w-md">
        {/* Branding */}
        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-600 shadow-lg shadow-emerald-200 mb-4">
            <Stethoscope className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-emerald-800 tracking-tight">
            Medassist
          </h1>
          <p className="text-emerald-600/70 text-sm mt-1">
            Sistema de Gestión Médica
          </p>
        </div>

        <Card className="border-emerald-100 shadow-xl shadow-emerald-100/50">
          <CardHeader className="text-center">
            <CardTitle className="text-xl text-emerald-900">
              Iniciar Sesión
            </CardTitle>
            <CardDescription>
              Ingrese sus credenciales para acceder al sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email" className="text-emerald-800">
                  Correo Electrónico
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  className="border-emerald-200 focus-visible:ring-emerald-500/30 focus-visible:border-emerald-400"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-emerald-800">
                  Contraseña
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  className="border-emerald-200 focus-visible:ring-emerald-500/30 focus-visible:border-emerald-400"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200 transition-all"
                size="lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Iniciando sesión...
                  </>
                ) : (
                  'Iniciar Sesión'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-emerald-600/50 mt-6">
          Medassist &copy; 2026 &mdash; Sistema de Gestión Médica
        </p>
      </div>
    </div>
  )
}
