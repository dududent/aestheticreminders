import { db } from '../db'
import { addMonths } from '../utils/dateUtils'

/**
 * Called every time a treatment is created or updated.
 * Computes the correct recall dueDate and upserts the Recall record.
 */
export async function computeAndUpsertRecall(treatmentId: number): Promise<void> {
  const treatment = await db.treatment.findUniqueOrThrow({
    where: { id: treatmentId },
    include: { treatmentType: true },
  })

  // Resolve effective recall mode (treatment-level overrides type-level)
  const effectiveRecallMode = treatment.recallMode ?? treatment.treatmentType.recallMode

  if (effectiveRecallMode === 'NONE') {
    // Delete any existing PENDING recall
    await db.recall.deleteMany({
      where: { treatmentId, status: 'PENDING' },
    })
    return
  }

  // Resolve effective months
  const effectiveMonths = treatment.recallMonths ?? treatment.treatmentType.defaultRecallMonths
  if (!effectiveMonths) {
    console.warn(`[RecallEngine] No recall months defined for treatment ${treatmentId} — skipping`)
    return
  }

  const dueDate = addMonths(treatment.treatmentDate, effectiveMonths)

  // Check if a recall already exists
  const existing = await db.recall.findUnique({ where: { treatmentId } })

  if (!existing) {
    await db.recall.create({
      data: {
        patientId: treatment.patientId,
        treatmentId,
        dueDate,
        status: 'PENDING',
      },
    })
  } else if (existing.status === 'PENDING') {
    // Safe to update dueDate — recall hasn't been actioned yet
    await db.recall.update({
      where: { treatmentId },
      data: { dueDate },
    })
  }
  // If non-PENDING (actioned by staff) — leave it untouched
}

/**
 * Returns active recalls for the dashboard, with future-appointment suppression.
 * A recall is suppressed if the patient has ANY future SCHEDULED or RESCHEDULED appointment.
 */
export async function getActiveRecalls(window: 'overdue' | 'today' | 'week') {
  const now = new Date()
  const todayStart = new Date(now)
  todayStart.setHours(0, 0, 0, 0)
  const todayEnd = new Date(now)
  todayEnd.setHours(23, 59, 59, 999)

  let dueDateFilter: { lt?: Date; gte?: Date; lte?: Date }

  if (window === 'overdue') {
    dueDateFilter = { lt: todayStart }
  } else if (window === 'today') {
    dueDateFilter = { gte: todayStart, lte: todayEnd }
  } else {
    // week = tomorrow through +7 days
    const weekStart = new Date(todayEnd.getTime() + 1)
    const weekEnd = new Date(todayEnd)
    weekEnd.setDate(weekEnd.getDate() + 7)
    dueDateFilter = { gte: weekStart, lte: weekEnd }
  }

  const recalls = await db.recall.findMany({
    where: {
      status: 'PENDING',
      dueDate: dueDateFilter,
      // Suppression: exclude if patient has a future scheduled/rescheduled appointment
      patient: {
        appointments: {
          none: {
            date: { gt: now },
            status: { in: ['SCHEDULED', 'RESCHEDULED'] },
          },
        },
      },
    },
    include: {
      patient: {
        select: { id: true, firstName: true, lastName: true, phone: true },
      },
      treatment: {
        include: {
          treatmentType: { select: { id: true, name: true } },
          doctor: { select: { id: true, displayName: true } },
        },
      },
    },
    orderBy: { dueDate: 'asc' },
  })

  return recalls
}
