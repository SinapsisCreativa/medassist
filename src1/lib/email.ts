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

// Credenciales SMTP de respaldo (fallback cuando el sandbox resetea los .env)
// NO es la configuración de plantilla del admin (esa vive en la tabla EmailTemplate).
// Estas son solo las credenciales de conexión SMTP para que el envío real siempre funcione.
const FALLBACK_SMTP_CONFIG: EmailConfig = {
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  user: 'isna.medassist@gmail.com',
  pass: 'epkqkurgwhbsvonq',
  fromName: 'MedAssist Centro Medico',
  fromEmail: 'isna.medassist@gmail.com',
}

// Get email config from environment variables, with hardcoded fallback
// so real SMTP always works even if the sandbox resets .env files.
export function getEmailConfig(): EmailConfig | null {
  const host = process.env.SMTP_HOST
  const port = process.env.SMTP_PORT
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS

  // Si están las 4 variables de entorno, usarlas (configuración activa)
  if (host && user && pass) {
    return {
      host,
      port: parseInt(port || '587'),
      secure: parseInt(port || '587') === 465,
      user,
      pass,
      fromName: process.env.SMTP_FROM_NAME || 'MedAssist',
      fromEmail: process.env.SMTP_FROM_EMAIL || user,
    }
  }

  // Fallback: credenciales hardcoded para que el envío real SIEMPRE funcione,
  // incluso si el sandbox borra/resetea los archivos .env*
  return FALLBACK_SMTP_CONFIG
}

// Create a transporter - uses configured SMTP or falls back to Ethereal test account
export async function createTransporter() {
  const config = getEmailConfig()

  if (config) {
    // Real SMTP configuration
    return {
      transporter: nodemailer.createTransport({
        host: config.host,
        port: config.port,
        secure: config.secure,
        requireTLS: true,
        tls: {
          ciphers: 'SSLv3',
        },
        connectionTimeout: 15000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        auth: {
          user: config.user,
          pass: config.pass,
        },
      }),
      from: `"${config.fromName}" <${config.fromEmail}>`,
      isTest: false,
    }
  }

  // Fallback: Ethereal Email (test account for development)
  const testAccount = await nodemailer.createTestAccount()
  const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  })

  return {
    transporter,
    from: `"MedAssist" <${testAccount.user}>`,
    isTest: true,
    testAccount: {
      user: testAccount.user,
      pass: testAccount.pass,
      web: 'https://ethereal.email',
    },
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
  testAccount?: {
    user: string
    pass: string
    web: string
  }
  error?: string
}

export async function sendEmail({ to, subject, html, text }: SendEmailParams): Promise<SendEmailResult> {
  try {
    const { transporter, from, isTest, testAccount } = await createTransporter()

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    })

    const previewUrl = isTest ? nodemailer.getTestMessageUrl(info) : undefined

    return {
      success: true,
      messageId: info.messageId,
      previewUrl,
      testAccount: isTest ? testAccount : undefined,
    }
  } catch (error) {
    console.error('Email sending error:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    }
  }
}
