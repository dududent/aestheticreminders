import { Router, Request, Response } from 'express'
import { db } from '../db'
import { requireRole } from '../middleware/requireRole'
import { auditLog } from '../middleware/auditLog'
import { computeAndUpsertRecall } from '../services/recallEngine'

const router = Router({ mergeParams: true })

// GET /patients/:patientId/treatments
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const patientId = parseInt(req.params.patientId as string)
  const treatments = await db.treatment.findMany({
    where: { patientId },
    include: {
      treatmentType: true,
      doctor: { select: { id: true, displayName: true } },
      recall: true,
      appointments: { orderBy: { date: 'desc' }, take: 5 },
    },
    orderBy: { treatmentDate: 'desc' },
  })
  res.json({ treatments })
})

// POST /patients/:patientId/treatments (DOCTOR + ADMIN)
router.post('/', requireRole('DOCTOR', 'ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const patientId = parseInt(req.params.patientId as string)
  const { treatmentTypeId, treatmentDate, price, notes, recallMonths, recallMode } = req.body

  if (!treatmentTypeId || !treatmentDate) {
    res.status(400).json({ error: 'treatmentTypeId and treatmentDate are required' })
    return
  }

  const treatment = await db.treatment.create({
    data: {
      patientId,
      treatmentTypeId: parseInt(treatmentTypeId),
      doctorId: req.user!.userId,
      treatmentDate: new Date(treatmentDate),
      price: price ? parseFloat(price) : null,
      notes: notes || null,
      recallMonths: recallMonths ? parseInt(recallMonths) : null,
      recallMode: recallMode || null,
    },
  })

  // Trigger recall engine
  await computeAndUpsertRecall(treatment.id)

  const full = await db.treatment.findUnique({
    where: { id: treatment.id },
    include: {
      treatmentType: true,
      doctor: { select: { id: true, displayName: true } },
      recall: true,
    },
  })

  await auditLog(req, 'CREATE', 'treatments', treatment.id, { patientId, treatmentTypeId })
  res.status(201).json({ treatment: full })
})

// PUT /treatments/:id (DOCTOR + ADMIN)
router.put('/:id', requireRole('DOCTOR', 'ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  const { treatmentDate, price, notes, recallMonths, recallMode } = req.body

  const treatment = await db.treatment.update({
    where: { id },
    data: {
      ...(treatmentDate && { treatmentDate: new Date(treatmentDate) }),
      ...(price !== undefined && { price: price ? parseFloat(price) : null }),
      ...(notes !== undefined && { notes: notes || null }),
      ...(recallMonths !== undefined && { recallMonths: recallMonths ? parseInt(recallMonths) : null }),
      ...(recallMode !== undefined && { recallMode: recallMode || null }),
    },
  })

  // Re-run recall engine — only updates if recall is still PENDING
  await computeAndUpsertRecall(treatment.id)

  const full = await db.treatment.findUnique({
    where: { id },
    include: {
      treatmentType: true,
      doctor: { select: { id: true, displayName: true } },
      recall: true,
    },
  })

  await auditLog(req, 'UPDATE', 'treatments', id, req.body)
  res.json({ treatment: full })
})

export default router
