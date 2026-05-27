import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import { db } from '../db'
import { requireRole } from '../middleware/requireRole'
import { auditLog } from '../middleware/auditLog'

const router = Router()

// All user management is ADMIN only
router.use(requireRole('ADMIN'))

// GET /users
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const users = await db.user.findMany({
    select: { id: true, username: true, role: true, displayName: true, createdAt: true },
    orderBy: { displayName: 'asc' },
  })
  res.json({ users })
})

// POST /users
router.post('/', async (req: Request, res: Response): Promise<void> => {
  const { username, password, role, displayName } = req.body

  if (!username || !password || !role || !displayName) {
    res.status(400).json({ error: 'username, password, role, and displayName are required' })
    return
  }

  const validRoles = ['DOCTOR', 'SECRETARY', 'ADMIN']
  if (!validRoles.includes(role)) {
    res.status(400).json({ error: `role must be one of: ${validRoles.join(', ')}` })
    return
  }

  const existing = await db.user.findUnique({ where: { username } })
  if (existing) {
    res.status(409).json({ error: 'Username already taken' })
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)
  const user = await db.user.create({
    data: { username, passwordHash, role, displayName },
    select: { id: true, username: true, role: true, displayName: true, createdAt: true },
  })

  await auditLog(req, 'CREATE', 'users', user.id, { username, role, displayName })
  res.status(201).json({ user })
})

// PUT /users/:id
router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  const { role, displayName } = req.body

  const user = await db.user.update({
    where: { id },
    data: {
      ...(role && { role }),
      ...(displayName && { displayName }),
    },
    select: { id: true, username: true, role: true, displayName: true, createdAt: true },
  })

  await auditLog(req, 'UPDATE', 'users', id, req.body)
  res.json({ user })
})

// PUT /users/:id/password
router.put('/:id/password', async (req: Request, res: Response): Promise<void> => {
  const id = parseInt(req.params.id as string)
  const { password } = req.body

  if (!password || password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters' })
    return
  }

  const passwordHash = await bcrypt.hash(password, 12)
  await db.user.update({ where: { id }, data: { passwordHash } })

  await auditLog(req, 'PASSWORD_RESET', 'users', id)
  res.json({ ok: true })
})

export default router
