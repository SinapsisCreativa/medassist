import { requireRole } from '@/lib/api-access'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { sendEmail } from '@/lib/email'
import {
  getActiveTemplate,
  buildEmailHtml,
  buildEmailText,
  renderPlaceholders,
} from '@/lib/email-template'

// POST /api/send-reminders - Send email reminders to patients with appointments tomorrow
export async function POST() {
  try {
    const access = await requireRole(["ADMIN","OPERADOR"])
    if (!access.ok) return access.response
    // Calculate tomorrow's date
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const tomorrowStr = tomorrow.toISOString().split('T')[0] // YYYY-MM-DD

    // Find all appointments for tomorrow that are not cancelled or completed
    const appointments = await db.appointment.findMany({
      where: {
        date: tomorrowStr,
        status: { notIn: ['CANCELLED', 'COMPLETED'] },
      },
      include: {
        patient: {
          select: {
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
        doctor: {
          include: {
            user: {
              select: {
                name: true,
                lastName: true,
              },
            },
          },
        },
        nurse: {
          include: {
            user: {
              select: {
                name: true,
                lastName: true,
              },
            },
          },
        },
      },
    })

    if (appointments.length === 0) {
      return NextResponse.json({
        message: 'No hay turnos programados para mañana',
        date: tomorrowStr,
        sent: 0,
        logged: 0,
        failed: 0,
        results: [],
        testInfo: null,
      })
    }

    const results: Array<{
      patient: string
      email: string
      status: string
    }> = []

    let sentCount = 0
    let failedCount = 0

    // Load the active email template (from DB or default fallback)
    const template = await getActiveTemplate('reminder')

    // Process appointments in batches of 5 to avoid overloading SMTP
    const batchSize = 5
    for (let i = 0; i < appointments.length; i += batchSize) {
      const batch = appointments.slice(i, i + batchSize)

      const batchPromises = batch.map(async (appointment) => {
        const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
        const patientEmail = appointment.patient.email

        // Validate email
        if (!patientEmail || !patientEmail.includes('@')) {
          return {
            patient: patientName,
            email: patientEmail || 'sin email',
            status: 'failed - email inválido',
          }
        }

        const doctorInfo = appointment.doctor
          ? `Dr. ${appointment.doctor.user.name} ${appointment.doctor.user.lastName} (${appointment.doctor.specialty})`
          : appointment.nurse
            ? `Enf. ${appointment.nurse.user.name} ${appointment.nurse.user.lastName}`
            : 'Personal médico'

        // Contexto para reemplazo de placeholders
        const ctx = {
          paciente: patientName,
          fecha: tomorrowStr,
          hora: appointment.time,
          profesional: doctorInfo,
        }

        // Asunto con placeholders reemplazados
        const subject = renderPlaceholders(template.subject, ctx)

        // Cuerpo HTML armado con la plantilla (header + body + footer)
        const htmlBody = buildEmailHtml(template, ctx)

        // Versión texto plano (fallback)
        const textBody = buildEmailText(ctx)

        const emailResult = await sendEmail({
          to: patientEmail,
          subject,
          html: htmlBody,
          text: textBody,
        })

        if (emailResult.success) {
          sentCount++
          const statusParts = ['sent']
          if (emailResult.previewUrl) {
            statusParts.push(`preview: ${emailResult.previewUrl}`)
          }
          return {
            patient: patientName,
            email: patientEmail,
            status: statusParts.join(' - '),
            previewUrl: emailResult.previewUrl,
          }
        } else {
          failedCount++
          return {
            patient: patientName,
            email: patientEmail,
            status: `failed - ${emailResult.error}`,
          }
        }
      })

      const batchResults = await Promise.all(batchPromises)
      results.push(...batchResults)
    }

    // Determine test info (if using Ethereal, include credentials for the admin to check)
    const testInfo: { using: string; testAccountUrl?: string; message?: string } | null = (() => {
      // If any result has a previewUrl, we're using Ethereal test
      const withPreview = results.find((r) => 'previewUrl' in r && r.previewUrl)
      if (withPreview && 'previewUrl' in withPreview && withPreview.previewUrl) {
        return {
          using: 'Ethereal Email (cuenta de prueba)',
          testAccountUrl: 'https://ethereal.email',
          message: 'Los correos se enviaron a una cuenta de prueba. Configure SMTP real con variables de entorno para envío a pacientes reales.',
        }
      }
      return null
    })()

    return NextResponse.json({
      message: `Se procesaron ${appointments.length} recordatorios para el ${tomorrowStr}`,
      date: tomorrowStr,
      sent: sentCount,
      logged: 0,
      failed: failedCount,
      results: results.map((r) => ({
        patient: r.patient,
        email: r.email,
        status: r.status.startsWith('sent') ? 'sent' : r.status,
      })),
      testInfo,
    })
  } catch (error) {
    console.error('Error sending reminders:', error)
    return NextResponse.json(
      { error: 'Failed to send reminders' },
      { status: 500 }
    )
  }
}
