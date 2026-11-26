import type { Attendee, Bar, Payment, Profile, Session } from './types'

export interface Model {
  users: Profile[]
  bars: Bar[]
  /** sorted by date, time, id */
  sessions: Session[]
  attendees: Attendee[]
  payments: Payment[]
  userById: Map<number, Profile>
  barById: Map<number, Bar>
  sessionById: Map<number, Session>
  attendeesBySession: Map<number, Attendee[]>
  paymentsBySession: Map<number, Payment[]>
  attendeesByUser: Map<number, Attendee[]>
  paymentsByUser: Map<number, Payment[]>
  price(sessionId: number): number
  /** what a payment cost */
  amount(p: Payment): number
}

function group<T>(rows: T[], key: (r: T) => number): Map<number, T[]> {
  const m = new Map<number, T[]>()
  for (const r of rows) {
    const k = key(r)
    const list = m.get(k)
    if (list) list.push(r)
    else m.set(k, [r])
  }
  return m
}

export function buildModel(raw: {
  users: Profile[]
  bars: Bar[]
  sessions: Session[]
  attendees: Attendee[]
  payments: Payment[]
}): Model {
  const users = [...raw.users].sort((a, b) => a.name.localeCompare(b.name))
  const sessions = [...raw.sessions].sort(
    (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.id - b.id,
  )
  const barById = new Map(raw.bars.map((b) => [b.id, b]))
  const sessionById = new Map(sessions.map((s) => [s.id, s]))
  const price = (sessionId: number) => barById.get(sessionById.get(sessionId)?.bar_id ?? -1)?.price ?? 0

  return {
    users,
    bars: raw.bars,
    sessions,
    attendees: raw.attendees,
    payments: raw.payments,
    userById: new Map(users.map((u) => [u.id, u])),
    barById,
    sessionById,
    attendeesBySession: group(raw.attendees, (a) => a.payment_session_id),
    paymentsBySession: group(raw.payments, (p) => p.payment_session_id),
    attendeesByUser: group(raw.attendees, (a) => a.user_id),
    paymentsByUser: group(raw.payments, (p) => p.user_id),
    price,
    amount: (p) => p.count * price(p.payment_session_id),
  }
}
