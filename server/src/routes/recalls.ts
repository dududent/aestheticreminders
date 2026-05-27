import { Router, Request, Response } from 'express'
import { db } from '../db'
import { auditLog } from '../middleware/auditLog'
import { getActiveRecalls } from '../services/recallEngine'

const router = Router()

// GET /recalls?window=overdue|today|week
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const window = (req.query.window as string) || 'overdue'

  if (!['overdue', 'today', 'week'].includes(window)) {
    res.status(400).json({ error: 'window must be overdue, today, or week' })
    return
  }

  const recalls = await getActiveRecalls(window as 'overdue' | 'today' | 'week')
  res.json({ recalls })
})

// GET /recalls/all — all recalls with optional status filter (for patient profile)
router.get('/all', async (req: Request, res: Response): Promise<void> => {
  const { status, patientId } = req.query as Record<string, string>

  const recalls = await db.recall.findMany({
    where: {
      ...(status && { status }),
      ...(patientId && { patientId: parseInt(patientId) }),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
      treatment: { include: { treatmentType: true } },
    },
    orderBy: { dueDate: 'desc' },
    take: 100,
  })

  res.json({ recalls })
})

// PUT /recalls/:id/status
router.put('/:id/status', async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  const { status, notes, contactedDate } = req.body

  const validStatuses = ['PENDING', 'CONTACTED', 'SCHEDULED', 'COMPLETED', 'IGNORED', 'CANCELLED']
  if (!validStatuses.includes(status)) {
    res.status(400).json({ error: `status must be one of: ${validStatuses.join(', ')}` })
    return
  }

  const recall = await db.recall.update({
    where: { id },
    data: {
      status,
      ...(notes !== undefined && { notes }),
      ...(contactedDate && { contactedDate: new Date(contactedDate) }),
      ...(status === 'CONTACTED' && !contactedDate && { contactedDate: new Date() }),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
      treatment: { include: { treatmentType: true } },
    },
  })

  await auditLog(req, 'STATUS_CHANGE', 'recalls', id, { status, previousStatus: recall.status })
  res.json({ recall })
})

export default router
