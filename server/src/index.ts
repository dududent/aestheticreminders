import './config' // load & validate env vars first
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import path from 'path'
import { config } from './config'
import { initDb } from './db'
import apiRouter from './routes/index'

const app = express()
const isProduction = config.nodeEnv === 'production'

// CORS — in production the React app is served from the same origin, so
// we only need CORS for local development where client runs on a different port
if (!isProduction) {
  app.use(cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  }))
} else {
  // In production allow any origin (Railway assigns a random subdomain)
  // but keep credentials for cookie-based auth
  app.use(cors({ origin: true, credentials: true }))
}

app.use(express.json())
app.use(cookieParser())

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// API routes
app.use('/api/v1', apiRouter)

// In production: serve the built React app for all non-API routes (SPA fallback)
if (isProduction) {
  const clientDist = path.join(__dirname, '../../client/dist')
  app.use(express.static(clientDist))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'))
  })
}

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Error]', err.message)
  res.status(500).json({ error: 'Internal server error', message: err.message })
})

async function start() {
  await initDb()
  app.listen(config.port, '0.0.0.0', () => {
    console.log(`\n🏥 AestheticReminders running on port ${config.port}`)
    console.log(`   Mode: ${config.nodeEnv}`)
    console.log(`   Health: http://localhost:${config.port}/health\n`)
  })
}

start().catch(err => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
