import { Router } from 'express'
import { verifyJwt } from '../middleware/auth'
import authRouter from './auth'
import patientsRouter from './patients'
import treatmentTypesRouter from './treatmentTypes'
import treatmentsRouter from './treatments'
import appointmentsRouter from './appointments'
import recallsRouter from './recalls'
import usersRouter from './users'

const router = Router()

// Public routes
router.use('/auth', authRouter)

// Protected routes (all require JWT)
router.use(verifyJwt)
router.use('/patients', patientsRouter)
router.use('/patients/:patientId/treatments', treatmentsRouter)
router.use('/treatments', treatmentsRouter)
router.use('/treatment-types', treatmentTypesRouter)
router.use('/appointments', appointmentsRouter)
router.use('/recalls', recallsRouter)
router.use('/users', usersRouter)

export default router
