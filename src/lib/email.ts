import nodemailer from 'nodemailer'

export interface EmailConfig {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  fromName: string
  fromEmail: string
}

export function getEmailConfig(): EmailConfig | null {
  const { SMTP_HOST: host, SMTP_USER: user, SMTP_PASS: pass } = process.env
  const port = Number(process.env.SMTP_PORT || 587)
  if (!host || !user || !pass || !Number.isInteger(port) || port < 1 || port > 65535) return null
  return {
    host, port, secure: port === 465, user, pass,
    fromName: process.env.SMTP_FROM_NAME || 'MedAssist',
    fromEmail: process.env.SMTP_FROM_EMAIL || user,
  }
}

export async function createTransporter() {
  const config = getEmailConfig()
  if (!config) throw new Error('Configure SMTP_HOST, SMTP_USER y SMTP_PASS')
  return {
    transporter: nodemailer.createTransport({
      host: config.host, port: config.port, secure: config.secure,
      requireTLS: !config.secure,
      connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
      auth: { user: config.user, pass: config.pass },
    }),
    from: `"${config.fromName}" <${config.fromEmail}>`,
  }
}

export interface SendEmailParams {
  to: string
  subject: string
  html: string
  text: string
}
export interface SendEmailResult {
  success: boolean
  messageId?: string
  previewUrl?: string
  error?: string
}
export async function sendEmail({ to, subject, html, text }: SendEmailParams): Promise<SendEmailResult> {
  try {
    const { transporter, from } = await createTransporter()
    const info = await transporter.sendMail({ from, to, subject, html, text })
    return { success: true, messageId: info.messageId }
  } catch {
    return { success: false, error: 'No se pudo enviar el correo. Compruebe la configuración SMTP.' }
  }
}
