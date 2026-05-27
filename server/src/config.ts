import dotenv from 'dotenv'
// Load .env file in development; in production (Railway) vars are injected directly
dotenv.config()

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be set in environment variables')
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be set in environment variables')

export const config = {
  jwtSecret: process.env.JWT_SECRET,
  port: parseInt(process.env.PORT || '3001', 10),
  databaseUrl: process.env.DATABASE_URL,
  nodeEnv: process.env.NODE_ENV || 'development',
}
