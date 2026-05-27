import { Router, Request, Response } from 'express'
import { db } from '../db'
import { auditLog } from '../middleware/auditLog'

const router = Router({ mergeParams: true })

// GET /appointments — list with optional filters
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const { from, to, patientId, status } = req.query as Record<string, string>

  const appointments = await db.appointment.findMany({
    where: {
      ...(patientId && { patientId: parseInt(patientId) }),
      ...(status && { status }),
      ...(from || to
        ? {
            date: {
              ...(from && { gte: new Date(from) }),
              ...(to && { lte: new Date(to) }),
            },
          }
        : {}),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
      treatment: { include: { treatmentType: { select: { id: true, name: true } } } },
    },
    orderBy: { date: 'asc' },
    take: 200,
  })

  res.json({ appointments })
})

// POST /appointments — create
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const { patientId, treatmentId, date, status, notes } = req.body

  if (!patientId || !date) {
    res.status(400).json({ error: 'patientId and date are required' })
    return
  }

  const appointment = await db.appointment.create({
    data: {
      patientId: parseInt(patientId),
      treatmentId: treatmentId ? parseInt(treatmentId) : null,
      date: new Date(date),
      status: status || 'SCHEDULED',
      notes: notes || null,
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
      treatment: { include: { treatmentType: { select: { id: true, name: true } } } },
    },
  })

  await auditLog(req, 'CREATE', 'appointments', appointment.id, { patientId, date })
  res.status(201).json({ appointment })
})

// PUT /appointments/:id — update status, date, notes
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  const { date, status, notes, treatmentId } = req.body

  const appointment = await db.appointment.update({
    where: { id },
    data: {
      ...(date && { date: new Date(date) }),
      ...(status && { status }),
      ...(notes !== undefined && { notes: notes || null }),
      ...(treatmentId !== undefined && { treatmentId: treatmentId ? parseInt(treatmentId) : null }),
    },
    include: {
      patient: { select: { id: true, firstName: true, lastName: true, phone: true } },
      treatment: { include: { treatmentType: { select: { id: true, name: true } } } },
    },
  })

  await auditLog(req, 'UPDATE', 'appointments', id, req.body)
  res.json({ appointment })
})

// DELETE /appointments/:id
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  await db.appointment.delete({ where: { id } })
  await auditLog(req, 'DELETE', 'appointments', id)
  res.json({ ok: true })
})

export default router
