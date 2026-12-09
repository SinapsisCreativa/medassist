import { db } from '@/lib/db'

// Tipos de plantilla soportados (extensible para futuro)
export type EmailTemplateType = 'reminder' | 'cancellation' | 'birthday'

export interface EmailTemplateData {
  id: string
  type: string
  subject: string
  bodyHtml: string
  logoUrl: string | null
  logoText: string | null
  headerColor: string
  accentColor: string
  active: boolean
}

// Plantilla por defecto (fallback si el admin nunca configuró nada)
// Mantiene exactamente el mismo diseño que tenía el send-reminders original
export const DEFAULT_TEMPLATE: Omit<EmailTemplateData, 'id' | 'type' | 'active'> = {
  subject: 'Recordatorio de turno - MedAssist',
  bodyHtml: `<p>Estimado/a <strong>{{paciente}}</strong>,</p>
      <p>Le recordamos que tiene un turno programado para <strong>mañana</strong>:</p>
      <div class="appointment-details">
        <div class="detail-row">
          <span class="detail-label">📅 Fecha:</span>
          <span class="detail-value">{{fecha}}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">🕐 Hora:</span>
          <span class="detail-value">{{hora}}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">👨‍⚕️ Profesional:</span>
          <span class="detail-value">{{profesional}}</span>
        </div>
      </div>
      <p>⚠️ Por favor, llegue <strong>10 minutos antes</strong> de su turno.</p>
      <p>Si necesita cancelar o reprogramar, comuníquese con nuestra recepción.</p>
      <p>Atentamente,<br><strong>Centro Médico MedAssist</strong></p>`,
  logoUrl: null,
  logoText: '🩺 MedAssist',
  headerColor: '#059669',
  accentColor: '#0d9488',
}

// Datos que se reemplazan en la plantilla
export interface TemplateContext {
  paciente: string
  fecha: string
  hora: string
  profesional: string
}

// Obtiene la plantilla activa de la DB, o el fallback por defecto
export async function getActiveTemplate(
  type: EmailTemplateType = 'reminder'
): Promise<EmailTemplateData> {
  const tpl = await db.emailTemplate.findFirst({
    where: { type, active: true },
    orderBy: { updatedAt: 'desc' },
  })

  if (!tpl) {
    return {
      id: 'default',
      type,
      active: true,
      ...DEFAULT_TEMPLATE,
    }
  }

  return tpl
}

// Reemplaza los placeholders {{...}} en un texto
export function renderPlaceholders(text: string, ctx: TemplateContext): string {
  return text
    .replace(/\{\{\s*paciente\s*\}\}/g, ctx.paciente)
    .replace(/\{\{\s*fecha\s*\}\}/g, ctx.fecha)
    .replace(/\{\{\s*hora\s*\}\}/g, ctx.hora)
    .replace(/\{\{\s*profesional\s*\}\}/g, ctx.profesional)
}

// Construye el HTML completo del email con el header/footer y la plantilla
export function buildEmailHtml(template: EmailTemplateData, ctx: TemplateContext): string {
  const bodyContent = renderPlaceholders(template.bodyHtml, ctx)
  const headerColor = template.headerColor || DEFAULT_TEMPLATE.headerColor
  const accentColor = template.accentColor || DEFAULT_TEMPLATE.accentColor

  // Logo: si hay URL, mostrar imagen; si no, mostrar texto/emoji
  const logoHtml = template.logoUrl
    ? `<img src="${template.logoUrl}" alt="Logo" style="max-height: 48px; max-width: 200px; display: inline-block; vertical-align: middle;" />`
    : `<p class="logo">${template.logoText || '🩺 MedAssist'}</p>`

  const logoSubtitle = template.logoText && !template.logoUrl
    ? `<p class="subtitle">Centro Médico</p>`
    : ''

  return `<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, ${headerColor}, ${accentColor}); color: white; padding: 20px; border-radius: 8px 8px 0 0; text-align: center; }
    .content { background: #ffffff; border: 1px solid #e5e7eb; padding: 24px; border-radius: 0 0 8px 8px; }
    .appointment-details { background: #f0fdf4; border-left: 4px solid ${accentColor}; padding: 16px; margin: 16px 0; border-radius: 4px; }
    .detail-row { display: flex; margin: 8px 0; }
    .detail-label { font-weight: bold; min-width: 100px; color: #374151; }
    .detail-value { color: ${headerColor}; font-weight: 600; }
    .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #9ca3af; }
    .logo { font-size: 24px; font-weight: bold; margin: 0; }
    .subtitle { font-size: 14px; opacity: 0.9; margin: 4px 0 0 0; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      ${logoHtml}
      ${logoSubtitle}
    </div>
    <div class="content">
      ${bodyContent}
    </div>
    <div class="footer">
      <p>Este es un correo automático, por favor no responder directamente.</p>
    </div>
  </div>
</body>
</html>`
}

// Construye una versión texto plano (fallback para clientes que no soportan HTML)
export function buildEmailText(ctx: TemplateContext): string {
  return `Estimado/a ${ctx.paciente},

Le recordamos que tiene un turno programado para mañana:

  Fecha: ${ctx.fecha}
  Hora: ${ctx.hora}
  Profesional: ${ctx.profesional}

Por favor, llegue 10 minutos antes de su turno.

Si necesita cancelar o reprogramar, comuníquese con nuestra recepción.

Atentamente,
Centro Médico MedAssist`
}

// Lista de placeholders disponibles para mostrar al admin en la UI
export const AVAILABLE_PLACEHOLDERS: Array<{ token: string; label: string; example: string }> = [
  { token: '{{paciente}}', label: 'Nombre del paciente', example: 'Juan Pérez' },
  { token: '{{fecha}}', label: 'Fecha del turno', example: '2026-06-27' },
  { token: '{{hora}}', label: 'Hora del turno', example: '09:00' },
  { token: '{{profesional}}', label: 'Profesional asignado', example: 'Dr. Carlos Rodríguez (Cardiología)' },
]
