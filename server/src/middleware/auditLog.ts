import { Request, Response, NextFunction } from 'express'
import { db } from '../db'

/**
 * Call this after a successful mutation to write an audit log entry.
 * Usage: auditLog(req, 'CREATE', 'patients', newPatient.id, payload)
 */
export async function auditLog(
  req: Request,
  action: string,
  tableName: string,
  recordId?: number,
  payload?: object,
): Promise<void> {
  if (!req.user) return
  try {
    await db.auditLog.create({
      data: {
        userId: req.user.userId,
        action,
        tableName,
        recordId,
        payload: payload ? JSON.stringify(payload) : undefined,
      },
    })
  } catch (err) {
    // Never fail the request due to audit log errors — just log
    console.error('[AuditLog] Failed to write audit log:', err)
  }
}
