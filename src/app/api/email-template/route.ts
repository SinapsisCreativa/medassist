import { requireRole } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import {
  getActiveTemplate,
  DEFAULT_TEMPLATE,
  type EmailTemplateType,
} from '@/lib/email-template'

// GET /api/email-template?type=reminder
// Devuelve la plantilla activa (de la DB o el fallback por defecto)
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const type = (searchParams.get('type') || 'reminder') as EmailTemplateType

    const template = await getActiveTemplate(type)
    const isDefault = template.id === 'default'

    return NextResponse.json({
      template,
      isDefault,
      defaultTemplate: DEFAULT_TEMPLATE,
    })
  } catch (error) {
    console.error('Error fetching email template:', error)
    return NextResponse.json(
      { error: 'Failed to fetch email template' },
      { status: 500 }
    )
  }
}

// PUT /api/email-template
// Crea o actualiza la plantilla activa del tipo indicado.
// Si ya existe una activa, la reemplaza (crea una nueva y desactiva la vieja,
// manteniendo historial). Body: { type, subject, bodyHtml, logoUrl, logoText, headerColor, accentColor }
export async function PUT(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const body = await request.json()
    const {
      type = 'reminder',
      subject,
      bodyHtml,
      logoUrl,
      logoText,
      headerColor,
      accentColor,
    } = body

    if (!subject || typeof subject !== 'string' || subject.trim() === '') {
      return NextResponse.json(
        { error: 'El asunto es obligatorio' },
        { status: 400 }
      )
    }
    if (!bodyHtml || typeof bodyHtml !== 'string' || bodyHtml.trim() === '') {
      return NextResponse.json(
        { error: 'El cuerpo del correo es obligatorio' },
        { status: 400 }
      )
    }

    // Desactivar plantillas anteriores del mismo tipo
    await db.emailTemplate.updateMany({
      where: { type, active: true },
      data: { active: false },
    })

    // Crear la nueva plantilla activa
    const template = await db.emailTemplate.create({
      data: {
        type,
        subject: subject.trim(),
        bodyHtml,
        logoUrl: logoUrl || null,
        logoText: logoText || null,
        headerColor: headerColor || DEFAULT_TEMPLATE.headerColor,
        accentColor: accentColor || DEFAULT_TEMPLATE.accentColor,
        active: true,
      },
    })

    return NextResponse.json({ template, isDefault: false })
  } catch (error) {
    console.error('Error saving email template:', error)
    return NextResponse.json(
      { error: 'Failed to save email template' },
      { status: 500 }
    )
  }
}

// POST /api/email-template/preview (manejado aquí como acción distinta vía ?action=preview)
// Construye una vista previa con datos de ejemplo
export async function POST(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { subject, bodyHtml, logoUrl, logoText, headerColor, accentColor } = body

    // Plantilla temporal solo para preview (no se guarda)
    const template = {
      id: 'preview',
      type: 'reminder',
      subject: subject || DEFAULT_TEMPLATE.subject,
      bodyHtml: bodyHtml || DEFAULT_TEMPLATE.bodyHtml,
      logoUrl: logoUrl || null,
      logoText: logoText || null,
      headerColor: headerColor || DEFAULT_TEMPLATE.headerColor,
      accentColor: accentColor || DEFAULT_TEMPLATE.accentColor,
      active: true,
    }

    // Datos de ejemplo para la vista previa
    const { buildEmailHtml } = await import('@/lib/email-template')
    const html = buildEmailHtml(template, {
      paciente: 'Juan Pérez',
      fecha: '2026-06-27',
      hora: '09:00',
      profesional: 'Dr. Carlos Rodríguez (Cardiología)',
    })

    return NextResponse.json({ html, subject: template.subject })
  } catch (error) {
    console.error('Error building preview:', error)
    return NextResponse.json(
      { error: 'Failed to build preview' },
      { status: 500 }
    )
  }
}
