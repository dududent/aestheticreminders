import { Router, Request, Response } from 'express'
import { db } from '../db'
import { auditLog } from '../middleware/auditLog'

const router = Router()

// GET /patients — search + list
router.get('/', async (req: Request, res: Response): Promise<void> => {
  const { q = '', page = '1', limit = '20' } = req.query as Record<string, string>
  const skip = (parseInt(page) - 1) * parseInt(limit)
  const take = parseInt(limit)

  const where = q
    ? {
        OR: [
          { firstName: { contains: q } },
          { lastName: { contains: q } },
          { phone: { contains: q } },
          { nationalId: { contains: q } },
        ],
      }
    : {}

  const [patients, total] = await Promise.all([
    db.patient.findMany({
      where,
      skip,
      take,
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      include: {
        _count: { select: { treatments: true, recalls: true, appointments: true } },
      },
    }),
    db.patient.count({ where }),
  ])

  res.json({ patients, total, page: parseInt(page), limit: take })
})

// POST /patients — create
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const { firstName, lastName, nationalId, gender, phone, birthDate, notes } = req.body

  if (!firstName || !lastName || !phone) {
    res.status(400).json({ error: 'firstName, lastName, and phone are required' })
    return
  }

  // Check duplicate nationalId
  if (nationalId) {
    const existing = await db.patient.findUnique({ where: { nationalId } })
    if (existing) {
      res.status(409).json({ error: 'A patient with this ID number already exists', existingId: existing.id })
      return
    }
  }

  const patient = await db.patient.create({
    data: {
      firstName, lastName,
      nationalId: nationalId || null,
      gender: gender || null,
      phone,
      birthDate: birthDate ? new Date(birthDate) : null,
      notes: notes || null,
    },
  })

  await auditLog(req, 'CREATE', 'patients', patient.id, { firstName, lastName, phone })
  res.status(201).json({ patient })
})

// GET /patients/:id — full profile
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)

  const patient = await db.patient.findUnique({
    where: { id },
    include: {
      treatments: {
        include: {
          treatmentType: true,
          doctor: { select: { id: true, displayName: true } },
          recall: true,
        },
        orderBy: { treatmentDate: 'desc' },
      },
      recalls: {
        include: {
          treatment: { include: { treatmentType: true } },
        },
        orderBy: { dueDate: 'asc' },
      },
      appointments: {
        orderBy: { date: 'desc' },
        take: 20,
      },
    },
  })

  if (!patient) {
    res.status(404).json({ error: 'Patient not found' })
    return
  }

  res.json({ patient })
})

// PUT /patients/:id — update
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  const { firstName, lastName, nationalId, gender, phone, birthDate, notes } = req.body

  const patient = await db.patient.update({
    where: { id },
    data: {
      ...(firstName && { firstName }),
      ...(lastName && { lastName }),
      ...(nationalId !== undefined && { nationalId: nationalId || null }),
      ...(gender !== undefined && { gender: gender || null }),
      ...(phone && { phone }),
      ...(birthDate !== undefined && { birthDate: birthDate ? new Date(birthDate) : null }),
      ...(notes !== undefined && { notes: notes || null }),
    },
  })

  await auditLog(req, 'UPDATE', 'patients', id, req.body)
  res.json({ patient })
})

export default router
