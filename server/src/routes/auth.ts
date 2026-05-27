import { Router, Request, Response } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../db'
import { config } from '../config'
import { verifyJwt } from '../middleware/auth'
import { auditLog } from '../middleware/auditLog'

const router = Router()

// POST /auth/login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { username, password } = req.body

  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required' })
    return
  }

  const user = await db.user.findUnique({ where: { username } })
  if (!user) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const valid = await bcrypt.compare(password, user.passwordHash)
  if (!valid) {
    res.status(401).json({ error: 'Invalid credentials' })
    return
  }

  const token = jwt.sign(
    { userId: user.id, role: user.role, displayName: user.displayName },
    config.jwtSecret,
    { expiresIn: '12h' },
  )

  // Set httpOnly cookie for auto-login on refresh
  res.cookie('token', token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 12 * 60 * 60 * 1000, // 12 hours
  })

  // Write audit log (fire and forget style — we have user info directly)
  await db.auditLog.create({
    data: { userId: user.id, action: 'LOGIN', tableName: 'users', recordId: user.id },
  }).catch(() => {})

  res.json({
    token,
    user: { id: user.id, username: user.username, role: user.role, displayName: user.displayName },
  })
})

// GET /auth/me — rehydrate session from cookie/token
router.get('/me', verifyJwt, async (req: Request, res: Response): Promise<void> => {
  const user = await db.user.findUnique({
    where: { id: req.user!.userId },
    select: { id: true, username: true, role: true, displayName: true },
  })
  if (!user) {
    res.status(404).json({ error: 'User not found' })
    return
  }
  res.json({ user })
})

// POST /auth/logout
router.post('/logout', verifyJwt, async (req: Request, res: Response): Promise<void> => {
  res.clearCookie('token')
  await auditLog(req, 'LOGOUT', 'users', req.user!.userId)
  res.json({ ok: true })
})

export default router
