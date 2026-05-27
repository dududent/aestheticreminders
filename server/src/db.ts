import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const db = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db

// Enable WAL mode for SQLite only (not needed for PostgreSQL)
export async function initDb() {
  if (process.env.DATABASE_PROVIDER === 'sqlite') {
    await db.$queryRawUnsafe('PRAGMA journal_mode=WAL')
    await db.$executeRawUnsafe('PRAGMA synchronous=NORMAL')
  }
}
