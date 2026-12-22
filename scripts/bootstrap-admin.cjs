// Run locally or once during a protected Vercel build. Never expose an HTTP bootstrap endpoint.
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')
const db = new PrismaClient()

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !email.includes('@') || !password || password.length < 12 || Buffer.byteLength(password) > 72) {
    throw new Error('ADMIN_EMAIL y ADMIN_PASSWORD (12-72 bytes) son obligatorios')
  }

  const existing = await db.user.findUnique({ where: { email } })
  if (existing) {
    if (existing.role !== 'ADMIN') throw new Error('El correo indicado ya existe y no pertenece a un administrador.')
    const valid = await bcrypt.compare(password, existing.password)
    if (!existing.active || !valid) {
      await db.user.update({
        where: { id: existing.id },
        data: { active: true, password: await bcrypt.hash(password, 12) },
      })
    }
    console.log('Administrador inicial verificado.')
    return
  }

  if (await db.user.count() !== 0) throw new Error('La base ya tiene usuarios; no se creó un administrador adicional.')
  await db.user.create({
    data: {
      email,
      password: await bcrypt.hash(password, 12),
      name: 'Administrador',
      lastName: 'MedAssist',
      role: 'ADMIN',
      active: true,
    },
  })
  console.log('Administrador inicial creado.')
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
}).finally(() => db.$disconnect())
