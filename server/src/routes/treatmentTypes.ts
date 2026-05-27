import { Router, Request, Response } from 'express'
import { db } from '../db'
import { requireRole } from '../middleware/requireRole'
import { auditLog } from '../middleware/auditLog'

const router = Router()

// GET /treatment-types
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const types = await db.treatmentType.findMany({ orderBy: { name: 'asc' } })
  res.json({ treatmentTypes: types })
})

// POST /treatment-types (ADMIN only)
router.post('/', requireRole('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const { name, defaultRecallMonths, recallMode } = req.body

  if (!name) {
    res.status(400).json({ error: 'name is required' })
    return
  }

  const type = await db.treatmentType.create({
    data: {
      name,
      defaultRecallMonths: defaultRecallMonths ? parseInt(defaultRecallMonths) : null,
      recallMode: recallMode || 'AUTO',
    },
  })

  await auditLog(req, 'CREATE', 'treatmentTypes', type.id, { name })
  res.status(201).json({ treatmentType: type })
})

// PUT /treatment-types/:id (ADMIN only)
router.put('/:id', requireRole('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  const { name, defaultRecallMonths, recallMode } = req.body

  const type = await db.treatmentType.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(defaultRecallMonths !== undefined && {
        defaultRecallMonths: defaultRecallMonths !== null ? parseInt(defaultRecallMonths) : null,
      }),
      ...(recallMode && { recallMode }),
    },
  })

  await auditLog(req, 'UPDATE', 'treatmentTypes', id, req.body)
  res.json({ treatmentType: type })
})

// DELETE /treatment-types/:id (ADMIN only)
router.delete('/:id', requireRole('ADMIN'), async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  await db.treatmentType.delete({ where: { id } })
  await auditLog(req, 'DELETE', 'treatmentTypes', id)
  res.json({ ok: true })
})

export default router
