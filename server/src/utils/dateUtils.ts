import { addMonths, startOfDay, endOfDay, addDays } from 'date-fns'

export { addMonths }

export function getWindowBounds(window: 'overdue' | 'today' | 'week'): { gte?: Date; lte: Date } {
  const now = new Date()
  const todayStart = startOfDay(now)
  const todayEnd = endOfDay(now)

  switch (window) {
    case 'overdue':
      return { lte: new Date(todayStart.getTime() - 1) } // before today
    case 'today':
      return { gte: todayStart, lte: todayEnd }
    case 'week':
      return { gte: new Date(todayEnd.getTime() + 1), lte: endOfDay(addDays(now, 7)) }
  }
}
