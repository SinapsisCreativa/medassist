import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import bcrypt from 'bcryptjs'

// POST /api/seed - Seed the database with sample data for testing
export async function POST() {
  try {
    // Check if data already exists
    const existingUsers = await db.user.count()
    if (existingUsers > 0) {
      return NextResponse.json(
        { error: 'Database already seeded. Clear data first.' },
        { status: 409 }
      )
    }

    const hashedAdminPassword = await bcrypt.hash('admin123', 10)
    const hashedOperPassword = await bcrypt.hash('oper123', 10)
    const hashedDoctorPassword = await bcrypt.hash('doc123', 10)
    const hashedNursePassword = await bcrypt.hash('enf123', 10)

    // 1. Create Admin user
    await db.user.create({
      data: {
        email: 'admin@medassist.com',
        password: hashedAdminPassword,
        name: 'Admin',
        lastName: 'Sistema',
        role: 'ADMIN',
        active: true,
      },
    })

    // 2. Create Operator user
    await db.user.create({
      data: {
        email: 'operador@medassist.com',
        password: hashedOperPassword,
        name: 'María',
        lastName: 'González',
        role: 'OPERADOR',
        active: true,
      },
    })

    // 3. Create 3 Doctor users with specialties and schedules
    const doctorSpecialties = [
      { name: 'Carlos', lastName: 'Rodríguez', email: 'dr.rodriguez@medassist.com', specialty: 'Cardiología', licenseNumber: 'MN-12345', officeNumber: '101' },
      { name: 'Ana', lastName: 'Martínez', email: 'dr.martinez@medassist.com', specialty: 'Dermatología', licenseNumber: 'MN-23456', officeNumber: '202' },
      { name: 'Roberto', lastName: 'López', email: 'dr.lopez@medassist.com', specialty: 'Pediatría', licenseNumber: 'MN-34567', officeNumber: '303' },
    ]

    const doctors = []
    for (const doc of doctorSpecialties) {
      const user = await db.user.create({
        data: {
          email: doc.email,
          password: hashedDoctorPassword,
          name: doc.name,
          lastName: doc.lastName,
          role: 'MEDICO',
          active: true,
          doctor: {
            create: {
              specialty: doc.specialty,
              licenseNumber: doc.licenseNumber,
              officeNumber: doc.officeNumber,
            },
          },
        },
        include: { doctor: true },
      })
      doctors.push(user)
    }

    // Create schedules for each doctor (Mon-Fri, Sat morning)
    for (const doctorUser of doctors) {
      if (!doctorUser.doctor) continue
      for (let day = 1; day <= 6; day++) {
        await db.schedule.create({
          data: {
            doctorId: doctorUser.doctor.id,
            dayOfWeek: day,
            startTime: '08:00',
            endTime: day === 6 ? '12:00' : '16:00',
          },
        })
      }
    }

    // 4. Create 2 Nurse users
    const nurseNames = [
      { name: 'Laura', lastName: 'Fernández', email: 'enf.fernandez@medassist.com' },
      { name: 'Pedro', lastName: 'Sánchez', email: 'enf.sanchez@medassist.com' },
    ]

    const nurses = []
    for (const nurse of nurseNames) {
      const user = await db.user.create({
        data: {
          email: nurse.email,
          password: hashedNursePassword,
          name: nurse.name,
          lastName: nurse.lastName,
          role: 'ENFERMERO',
          active: true,
          nurse: {
            create: {},
          },
        },
        include: { nurse: true },
      })
      nurses.push(user)
    }

    // 5. Create 10 sample patients with more variety
    const patientData = [
      { firstName: 'Juan', lastName: 'Pérez', dateOfBirth: '1985-03-15', sex: 'M', dni: '30123456', address: 'Av. Corrientes 1234', medicalCoverage: 'OSDE', phone: '11-5555-0001', email: 'juan.perez@email.com' },
      { firstName: 'María', lastName: 'García', dateOfBirth: '1990-07-22', sex: 'F', dni: '32654321', address: 'Callao 567', medicalCoverage: 'Swiss Medical', phone: '11-5555-0002', email: 'maria.garcia@email.com' },
      { firstName: 'José', lastName: 'Díaz', dateOfBirth: '1978-11-08', sex: 'M', dni: '25789012', address: 'Rivadavia 8901', medicalCoverage: 'PAMI', phone: '11-5555-0003', email: 'jose.diaz@email.com' },
      { firstName: 'Carolina', lastName: 'Torres', dateOfBirth: '1995-01-30', sex: 'F', dni: '35987654', address: 'Santa Fe 2345', medicalCoverage: 'Galeno', phone: '11-5555-0004', email: 'carolina.torres@email.com' },
      { firstName: 'Miguel', lastName: 'Ruiz', dateOfBirth: '1982-09-17', sex: 'M', dni: '28456789', address: 'Cabildo 678', medicalCoverage: 'IOMA', phone: '11-5555-0005', email: 'miguel.ruiz@email.com' },
      { firstName: 'Lucía', lastName: 'Moreno', dateOfBirth: '2000-05-10', sex: 'F', dni: '40111222', address: 'Av. Belgrano 456', medicalCoverage: 'OSDE', phone: '11-5555-0006', email: 'lucia.moreno@email.com' },
      { firstName: 'Fernando', lastName: 'Romero', dateOfBirth: '1972-12-25', sex: 'M', dni: '20333444', address: 'San Juan 890', medicalCoverage: 'PAMI', phone: '11-5555-0007', email: 'fernando.romero@email.com' },
      { firstName: 'Valentina', lastName: 'López', dateOfBirth: '1988-04-03', sex: 'F', dni: '29555666', address: 'Av. La Plata 234', medicalCoverage: 'Swiss Medical', phone: '11-5555-0008', email: 'valentina.lopez@email.com' },
      { firstName: 'Diego', lastName: 'Hernández', dateOfBirth: '1998-08-18', sex: 'M', dni: '38777888', address: 'Chile 567', medicalCoverage: 'Galeno', phone: '11-5555-0009', email: 'diego.hernandez@email.com' },
      { firstName: 'Sofía', lastName: 'González', dateOfBirth: '2003-02-14', sex: 'F', dni: '42999000', address: 'Av. Independencia 890', medicalCoverage: 'IOMA', phone: '11-5555-0010', email: 'sofia.gonzalez@email.com' },
    ]

    const patients = []
    for (const p of patientData) {
      const patient = await db.patient.create({
        data: {
          ...p,
          dateOfBirth: new Date(p.dateOfBirth),
          clinicalHistory: {
            create: {},
          },
        },
        include: { clinicalHistory: true },
      })
      patients.push(patient)
    }

    // 6. Create sample appointments for today and tomorrow
    const today = new Date().toISOString().split('T')[0]
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0]

    const appointmentSlots = ['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00', '15:30']

    // Today's appointments for doctors
    for (let i = 0; i < 6; i++) {
      const doctorUser = doctors[i % doctors.length]
      await db.appointment.create({
        data: {
          patientId: patients[i].id,
          doctorId: doctorUser.doctor!.id,
          date: today,
          time: appointmentSlots[i],
          status: i < 2 ? 'COMPLETED' : 'PENDING',
        },
      })
    }

    // Tomorrow's appointments for doctors
    for (let i = 0; i < 8; i++) {
      const doctorUser = doctors[i % doctors.length]
      await db.appointment.create({
        data: {
          patientId: patients[i].id,
          doctorId: doctorUser.doctor!.id,
          date: tomorrow,
          time: appointmentSlots[i],
          status: 'PENDING',
        },
      })
    }

    // Nurse appointments
    if (nurses[0].nurse) {
      await db.appointment.create({
        data: {
          patientId: patients[0].id,
          nurseId: nurses[0].nurse.id,
          date: today,
          time: '09:00',
          status: 'PENDING',
        },
      })
      await db.appointment.create({
        data: {
          patientId: patients[2].id,
          nurseId: nurses[0].nurse.id,
          date: today,
          time: '10:00',
          status: 'PENDING',
        },
      })
    }

    if (nurses[1].nurse) {
      await db.appointment.create({
        data: {
          patientId: patients[1].id,
          nurseId: nurses[1].nurse.id,
          date: today,
          time: '09:30',
          status: 'PENDING',
        },
      })
    }

    // Add sample clinical history entries
    const historyEntries = [
      { patientIdx: 0, notes: 'Paciente con antecedentes de hipertensión arterial. Control rutinario. Presión arterial 130/85 mmHg. Se mantiene con tratamiento habitual.', specialty: 'Cardiología', doctorLastName: 'Rodríguez', daysAgo: 30 },
      { patientIdx: 0, notes: 'Control de hipertensión. Mejoría en valores de presión arterial. Se ajusta dosis de enalapril a 10mg.', specialty: 'Cardiología', doctorLastName: 'Rodríguez', daysAgo: 7 },
      { patientIdx: 1, notes: 'Consulta por dermatitis en ambas manos. Se prescribe crema con corticoide y se indica evitar contacto con detergentes.', specialty: 'Dermatología', doctorLastName: 'Martínez', daysAgo: 14 },
      { patientIdx: 2, notes: 'Control pediátrico rutinario. Niño de 8 años con desarrollo normal. Esquema de vacunación al día.', specialty: 'Pediatría', doctorLastName: 'López', daysAgo: 60 },
      { patientIdx: 3, notes: 'Consulta por cefalea recurrente. Se solicita EEG y consulta con neurología.', specialty: 'Cardiología', doctorLastName: 'Rodríguez', daysAgo: 21 },
      { patientIdx: 4, notes: 'Lesión cutánea en brazo derecho. Biopsia descarta malignidad. Control en 3 meses.', specialty: 'Dermatología', doctorLastName: 'Martínez', daysAgo: 45 },
    ]

    for (const entry of historyEntries) {
      const patient = patients[entry.patientIdx]
      if (patient.clinicalHistory) {
        const entryDate = new Date()
        entryDate.setDate(entryDate.getDate() - entry.daysAgo)
        await db.clinicalHistoryEntry.create({
          data: {
            clinicalHistoryId: patient.clinicalHistory.id,
            notes: entry.notes,
            date: entryDate,
            time: '10:30',
            specialty: entry.specialty,
            doctorLastName: entry.doctorLastName,
          },
        })
      }
    }

    // Create sample videos for waiting room
    const videoData = [
      { title: 'Tips de Salud - Prevención Cardiovascular', url: 'https://sample-videos.com/video321/mp4/720/big_buck_bunny_720p_1mb.mp4', order: 1, active: true },
      { title: 'Cuidado de la Piel - Recomendaciones', url: 'https://sample-videos.com/video321/mp4/720/big_buck_bunny_720p_2mb.mp4', order: 2, active: true },
    ]

    for (const v of videoData) {
      await db.video.create({ data: v })
    }

    return NextResponse.json({
      message: 'Database seeded successfully',
      credentials: {
        admin: 'admin@medassist.com / admin123',
        operador: 'operador@medassist.com / oper123',
        medicos: 'dr.rodriguez@medassist.com, dr.martinez@medassist.com, dr.lopez@medassist.com / doc123',
        enfermeros: 'enf.fernandez@medassist.com, enf.sanchez@medassist.com / enf123',
      },
      data: {
        users: 7,
        patients: patients.length,
        doctors: doctors.length,
        nurses: nurses.length,
        clinicalHistoryEntries: historyEntries.length,
      },
    }, { status: 201 })
  } catch (error) {
    console.error('Error seeding database:', error)
    return NextResponse.json(
      { error: 'Failed to seed database', details: String(error) },
      { status: 500 }
    )
  }
}
