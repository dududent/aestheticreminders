import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { addMonths, subMonths, addDays, subDays } from 'date-fns'

const db = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // ── Users ────────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('admin123', 12)
  const doctorHash = await bcrypt.hash('doctor123', 12)
  const receptHash = await bcrypt.hash('recept123', 12)

  const admin = await db.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: { username: 'admin', passwordHash: adminHash, role: 'ADMIN', displayName: 'Admin' },
  })

  const doctor = await db.user.upsert({
    where: { username: 'dr.sarah' },
    update: {},
    create: { username: 'dr.sarah', passwordHash: doctorHash, role: 'DOCTOR', displayName: 'Dr. Sarah Cohen' },
  })

  const secretary = await db.user.upsert({
    where: { username: 'reception' },
    update: {},
    create: { username: 'reception', passwordHash: receptHash, role: 'SECRETARY', displayName: 'Yael (Reception)' },
  })

  console.log('✅ Users created')

  // ── Treatment Types ───────────────────────────────────────────────────────
  const types = await Promise.all([
    db.treatmentType.upsert({ where: { name: 'Botox' }, update: {}, create: { name: 'Botox', defaultRecallMonths: 4, recallMode: 'AUTO' } }),
    db.treatmentType.upsert({ where: { name: 'Filler (Lips)' }, update: {}, create: { name: 'Filler (Lips)', defaultRecallMonths: 9, recallMode: 'AUTO' } }),
    db.treatmentType.upsert({ where: { name: 'Filler (Cheeks)' }, update: {}, create: { name: 'Filler (Cheeks)', defaultRecallMonths: 12, recallMode: 'AUTO' } }),
    db.treatmentType.upsert({ where: { name: 'PRP Hair Treatment' }, update: {}, create: { name: 'PRP Hair Treatment', defaultRecallMonths: 3, recallMode: 'AUTO' } }),
    db.treatmentType.upsert({ where: { name: 'Chemical Peel' }, update: {}, create: { name: 'Chemical Peel', defaultRecallMonths: 6, recallMode: 'AUTO' } }),
    db.treatmentType.upsert({ where: { name: 'Laser Hair Removal' }, update: {}, create: { name: 'Laser Hair Removal', defaultRecallMonths: 6, recallMode: 'MANUAL' } }),
    db.treatmentType.upsert({ where: { name: 'Consultation' }, update: {}, create: { name: 'Consultation', defaultRecallMonths: null, recallMode: 'NONE' } }),
    db.treatmentType.upsert({ where: { name: 'Thread Lift' }, update: {}, create: { name: 'Thread Lift', defaultRecallMonths: 18, recallMode: 'AUTO' } }),
    db.treatmentType.upsert({ where: { name: 'Skin Booster' }, update: {}, create: { name: 'Skin Booster', defaultRecallMonths: 6, recallMode: 'AUTO' } }),
  ])

  const [botox, lipFiller, cheekFiller, prp, chemPeel, laser, consultation, threadLift, skinBooster] = types
  console.log('✅ Treatment types created')

  // ── Patients ──────────────────────────────────────────────────────────────
  const patients = await Promise.all([
    db.patient.upsert({ where: { nationalId: '301234567' }, update: {}, create: { firstName: 'Maya', lastName: 'Levi', nationalId: '301234567', gender: 'FEMALE', phone: '054-1234567', birthDate: new Date('1990-03-15'), notes: 'Prefers morning appointments' } }),
    db.patient.upsert({ where: { nationalId: '302345678' }, update: {}, create: { firstName: 'Noa', lastName: 'Cohen', nationalId: '302345678', gender: 'FEMALE', phone: '052-2345678', birthDate: new Date('1985-07-22') } }),
    db.patient.upsert({ where: { nationalId: '303456789' }, update: {}, create: { firstName: 'Tamar', lastName: 'Mizrahi', nationalId: '303456789', gender: 'FEMALE', phone: '050-3456789', birthDate: new Date('1995-11-08'), notes: 'Sensitive skin' } }),
    db.patient.upsert({ where: { nationalId: '304567890' }, update: {}, create: { firstName: 'Oren', lastName: 'Ben-David', nationalId: '304567890', gender: 'MALE', phone: '053-4567890', birthDate: new Date('1978-02-14') } }),
    db.patient.upsert({ where: { nationalId: '305678901' }, update: {}, create: { firstName: 'Shira', lastName: 'Katz', nationalId: '305678901', gender: 'FEMALE', phone: '058-5678901', birthDate: new Date('1992-09-30') } }),
    db.patient.upsert({ where: { nationalId: '306789012' }, update: {}, create: { firstName: 'Dani', lastName: 'Shapiro', nationalId: '306789012', gender: 'FEMALE', phone: '054-6789012', birthDate: new Date('1988-04-17'), notes: 'No-show on previous appointment' } }),
    db.patient.upsert({ where: { nationalId: '307890123' }, update: {}, create: { firstName: 'Yael', lastName: 'Friedman', nationalId: '307890123', gender: 'FEMALE', phone: '052-7890123', birthDate: new Date('1975-12-03') } }),
    db.patient.upsert({ where: { nationalId: '308901234' }, update: {}, create: { firstName: 'Avi', lastName: 'Goldberg', nationalId: '308901234', gender: 'MALE', phone: '050-8901234', birthDate: new Date('1983-06-25') } }),
    db.patient.upsert({ where: { nationalId: '309012345' }, update: {}, create: { firstName: 'Ronit', lastName: 'Nachum', nationalId: '309012345', gender: 'FEMALE', phone: '053-9012345', birthDate: new Date('1998-01-19') } }),
    db.patient.upsert({ where: { nationalId: '310123456' }, update: {}, create: { firstName: 'Michal', lastName: 'Peretz', nationalId: '310123456', gender: 'FEMALE', phone: '058-0123456', birthDate: new Date('1970-08-11') } }),
  ])

  console.log('✅ Patients created')

  // Helper: dates relative to today
  const today = new Date()
  const d = (offsetMonths: number) => subMonths(today, offsetMonths)
  const fu = (offsetDays: number) => addDays(today, offsetDays)  // future

  // ── Treatments (spread over 6-18 months so recalls land in various buckets)
  // We call computeAndUpsertRecall manually here in seed for simplicity

  type RecallMode = 'AUTO' | 'MANUAL' | 'NONE'

  function calcRecallDue(treatmentDate: Date, months: number): Date {
    return addMonths(treatmentDate, months)
  }

  interface TreatmentSeed {
    patientId: number
    treatmentTypeId: number
    treatmentDate: Date
    price?: number
    notes?: string
    recallMonths?: number
    recallMode?: RecallMode
    effectiveRecallMonths: number | null
    effectiveRecallMode: RecallMode
  }

  const treatmentSeeds: TreatmentSeed[] = [
    // Maya - Botox 4 months ago → recall OVERDUE (due ~now)
    { patientId: patients[0].id, treatmentTypeId: botox.id, treatmentDate: d(4), price: 1200, effectiveRecallMonths: 4, effectiveRecallMode: 'AUTO' },
    // Noa - Lip Filler 10 months ago → recall OVERDUE
    { patientId: patients[1].id, treatmentTypeId: lipFiller.id, treatmentDate: d(10), price: 1800, effectiveRecallMonths: 9, effectiveRecallMode: 'AUTO' },
    // Tamar - Chemical Peel 6 months ago → recall OVERDUE
    { patientId: patients[2].id, treatmentTypeId: chemPeel.id, treatmentDate: d(6), price: 900, effectiveRecallMonths: 6, effectiveRecallMode: 'AUTO' },
    // Oren - PRP 3 months ago → recall DUE TODAY (approx)
    { patientId: patients[3].id, treatmentTypeId: prp.id, treatmentDate: subDays(d(3), 0), price: 2200, effectiveRecallMonths: 3, effectiveRecallMode: 'AUTO' },
    // Shira - Botox 3.5 months ago → recall DUE THIS WEEK
    { patientId: patients[4].id, treatmentTypeId: botox.id, treatmentDate: subDays(d(4), -14), price: 1100, effectiveRecallMonths: 4, effectiveRecallMode: 'AUTO' },
    // Dani - Skin Booster 5.5 months ago → recall THIS WEEK
    { patientId: patients[5].id, treatmentTypeId: skinBooster.id, treatmentDate: subDays(d(6), -14), price: 1400, effectiveRecallMonths: 6, effectiveRecallMode: 'AUTO' },
    // Yael - Cheek Filler 12 months ago → recall OVERDUE (has future appt — should be SUPPRESSED)
    { patientId: patients[6].id, treatmentTypeId: cheekFiller.id, treatmentDate: d(12), price: 2500, effectiveRecallMonths: 12, effectiveRecallMode: 'AUTO' },
    // Avi - Thread Lift 18 months ago → recall OVERDUE (has future appt — should be SUPPRESSED)
    { patientId: patients[7].id, treatmentTypeId: threadLift.id, treatmentDate: d(18), price: 4500, effectiveRecallMonths: 18, effectiveRecallMode: 'AUTO' },
    // Ronit - Laser (MANUAL recall, custom 4 months) → OVERDUE
    { patientId: patients[8].id, treatmentTypeId: laser.id, treatmentDate: d(5), price: 800, recallMonths: 4, recallMode: 'MANUAL', effectiveRecallMonths: 4, effectiveRecallMode: 'MANUAL' },
    // Michal - Consultation (NONE recall) → no recall
    { patientId: patients[9].id, treatmentTypeId: consultation.id, treatmentDate: d(2), price: 300, effectiveRecallMonths: null, effectiveRecallMode: 'NONE' },
    // Maya - second Botox treatment from 8 months ago (older, recall already actioned)
    { patientId: patients[0].id, treatmentTypeId: botox.id, treatmentDate: d(8), price: 1200, effectiveRecallMonths: 4, effectiveRecallMode: 'AUTO' },
    // Noa - Botox 2 months ago → recall upcoming in 2 months (future)
    { patientId: patients[1].id, treatmentTypeId: botox.id, treatmentDate: d(2), price: 1200, effectiveRecallMonths: 4, effectiveRecallMode: 'AUTO' },
  ]

  const createdTreatments = []
  for (const seed of treatmentSeeds) {
    const t = await db.treatment.create({
      data: {
        patientId: seed.patientId,
        treatmentTypeId: seed.treatmentTypeId,
        doctorId: doctor.id,
        treatmentDate: seed.treatmentDate,
        price: seed.price,
        notes: seed.notes,
        recallMonths: seed.recallMonths,
        recallMode: seed.recallMode,
      },
    })
    createdTreatments.push({ ...t, effectiveRecallMonths: seed.effectiveRecallMonths, effectiveRecallMode: seed.effectiveRecallMode })

    // Create recall if applicable
    if (seed.effectiveRecallMode !== 'NONE' && seed.effectiveRecallMonths) {
      const dueDate = calcRecallDue(seed.treatmentDate, seed.effectiveRecallMonths)
      await db.recall.create({
        data: {
          patientId: seed.patientId,
          treatmentId: t.id,
          dueDate,
          status: 'PENDING',
        },
      })
    }
  }

  // Mark Maya's older recall as COMPLETED (she had a second visit)
  const mayaOlderTreatment = createdTreatments[10] // index 10 = older botox
  if (mayaOlderTreatment) {
    await db.recall.updateMany({
      where: { treatmentId: mayaOlderTreatment.id },
      data: { status: 'COMPLETED' },
    })
  }

  console.log('✅ Treatments and recalls created')

  // ── Appointments ──────────────────────────────────────────────────────────
  // Yael (patients[6]) has a future appointment → Yael's recall should be SUPPRESSED
  // Avi (patients[7]) has a future appointment → Avi's recall should be SUPPRESSED
  // A few more for calendar demo

  await db.appointment.createMany({
    data: [
      { patientId: patients[6].id, date: fu(14), status: 'SCHEDULED', notes: 'Follow-up cheek filler' },
      { patientId: patients[7].id, date: fu(7), status: 'SCHEDULED', notes: 'Thread lift review' },
      { patientId: patients[0].id, date: fu(3), status: 'SCHEDULED', notes: 'New Botox session' },
      { patientId: patients[4].id, date: fu(21), status: 'SCHEDULED', notes: 'Botox touch-up' },
      // Past appointments for history
      { patientId: patients[1].id, date: d(2), status: 'COMPLETED', notes: 'Lip filler top-up' },
      { patientId: patients[5].id, date: subDays(today, 30), status: 'NO_SHOW', notes: 'Did not show — second time' },
    ],
  })

  // NOTE: patients[0] (Maya) has a SCHEDULED future appointment but her recall
  // is also present — this tests that suppression works at query time.

  console.log('✅ Appointments created')
  console.log('\n🎉 Seed complete!')
  console.log('\nLogin credentials:')
  console.log('  admin / admin123     (ADMIN)')
  console.log('  dr.sarah / doctor123 (DOCTOR)')
  console.log('  reception / recept123 (SECRETARY)')
}

main()
  .catch(console.error)
  .finally(() => db.$disconnect())
