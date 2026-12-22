// Run locally against a new database. Never expose an HTTP bootstrap endpoint.
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const db = new PrismaClient()
async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !email.includes('@') || !password || password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error('ADMIN_EMAIL y ADMIN_PASSWORD (12-72 bytes) son obligatorios')
  }
  if (await db.user.count() !== 0) throw new Error('La base ya tiene usuarios; no se modificó nada.')
  const hash = await bcrypt.hash(password, 12)
  await db.user.create({ data: { email, password: hash, name: 'Administrador', lastName: 'MedAssist', role: 'ADMIN', active: true } })
  console.log('Administrador creado. Elimine ADMIN_PASSWORD de .env.')
}
main().catch((error) => { console.error(error.message); process.exitCode = 1 }).finally(() => db.$disconnect())
