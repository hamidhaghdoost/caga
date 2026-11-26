import { addDays, endOfISOWeek, format, getISODay, getISOWeek, getISOWeekYear, startOfISOWeek, startOfMonth, subDays } from 'date-fns'
import type { Model } from './model'
import { d, iso, round1, round2, today } from './format'

// ───────────────────────────────────────────────────────── shared helpers ──

export interface HeatGrid<T> {
  weeks: (({ date: string } & T) | null)[][]
  months: (string | null)[]
}

/** GitHub-style grid: one column per week (Monday first), 7 rows, month labels over the first week of each month. */
export function heatGrid<T>(start: Date, end: Date, cell: (dayIso: string) => T): HeatGrid<T> {
  const weeks: HeatGrid<T>['weeks'] = []
  const months: (string | null)[] = []
  let cursor = startOfISOWeek(start)
  let prevMonth: number | null = null

  while (cursor <= end) {
    const week: HeatGrid<T>['weeks'][number] = []
    let label: string | null = null
    for (let i = 0; i < 7; i++) {
      const day = addDays(cursor, i)
      if (day < start || day > end) {
        week.push(null)
        continue
      }
      week.push({ date: format(day, 'EEE, d MMM yyyy'), ...cell(iso(day)) })
      const month = day.getMonth() + 1
      if (label === null && month !== prevMonth) {
        // the first (partial) month gets no label, it would collide with the next one;
        // the year is shown whenever January starts
        label = prevMonth === null ? null : month === 1 ? format(day, 'MMM yyyy') : format(day, 'MMM')
        prevMonth = month
      }
    }
    weeks.push(week)
    months.push(label)
    cursor = addDays(cursor, 7)
  }
  return { weeks, months }
}

/** at least the last 365 days, and further back if the first coffee was earlier than that */
function heatRange(m: Model): { start: Date; end: Date } {
  const end = today()
  const fallback = subDays(end, 364)
  if (!m.sessions.length) return { start: fallback, end }
  const first = d(m.sessions.reduce((min, s) => (s.date < min ? s.date : min), m.sessions[0].date))
  return { start: first < fallback ? first : fallback, end }
}

interface Move {
  size: number
  from: number
  to: number
}

/** best rise (low -> later high) and worst fall (high -> later low) of a running balance */
function bestMoves(net: number[]): { rise: Move | null; fall: Move | null } {
  let minI = 0
  let maxI = 0
  let rise: Move = { size: 0, from: 0, to: 0 }
  let fall: Move = { size: 0, from: 0, to: 0 }
  net.forEach((v, i) => {
    if (v - net[minI] > rise.size) rise = { size: round2(v - net[minI]), from: minI, to: i }
    if (net[maxI] - v > fall.size) fall = { size: round2(net[maxI] - v), from: maxI, to: i }
    if (v < net[minI]) minI = i
    if (v > net[maxI]) maxI = i
  })
  return { rise: rise.size > 0 ? rise : null, fall: fall.size > 0 ? fall : null }
}

function sumBy<T>(rows: T[], f: (r: T) => number): number {
  return rows.reduce((s, r) => s + f(r), 0)
}

function addTo(map: Map<string, number>, key: string, v: number) {
  map.set(key, (map.get(key) ?? 0) + v)
}

export const activeUsers = (m: Model) => m.users.filter((u) => u.status === 'active')

/** the run of sessions the user attended without paying, ending at the latest one, and the longest such run */
function freeRideRuns(m: Model, userId: number): { current: number; longest: number } {
  const attended = new Set((m.attendeesByUser.get(userId) ?? []).map((a) => a.payment_session_id))
  const paid = new Set((m.paymentsByUser.get(userId) ?? []).map((p) => p.payment_session_id))
  const sessions = m.sessions.filter((s) => attended.has(s.id))
  let maxRun = 0
  let run = 0
  for (const s of sessions) {
    if (!paid.has(s.id)) {
      run++
      maxRun = Math.max(maxRun, run)
    } else run = 0
  }
  let current = 0
  for (let i = sessions.length - 1; i >= 0; i--) {
    if (!paid.has(sessions[i].id)) current++
    else break
  }
  return { current, longest: Math.max(maxRun, current) }
}

// ────────────────────────────────────────────────────────────── dashboard ──

export type Mark = 'paid_alone' | 'paid_with' | 'joined'

export function dashboard(m: Model, me: number) {
  const myPayments = m.paymentsByUser.get(me) ?? []
  const myAttendance = m.attendeesByUser.get(me) ?? []

  const totalPaid = sumBy(myPayments, (p) => m.amount(p))
  const sessionsJoined = myAttendance.length
  const sessionsPaid = myPayments.length
  const averagePerPay = sessionsPaid === 0 ? 0 : round2(totalPaid / sessionsPaid)
  const payRatio = sessionsJoined === 0 ? 0 : round1((sessionsPaid / sessionsJoined) * 100)
  const received = sumBy(myAttendance, (a) => m.price(a.payment_session_id))
  const netBalance = round2(received - totalPaid)

  // monthly / weekly spend
  const byMonth = new Map<string, number>()
  const byWeek = new Map<string, number>()
  for (const p of myPayments) {
    const date = d(m.sessionById.get(p.payment_session_id)!.date)
    addTo(byMonth, format(date, 'yyyy-MM'), m.amount(p))
    addTo(byWeek, iso(startOfISOWeek(date)), m.amount(p))
  }

  const monthly = { labels: [] as string[], data: [] as number[] }
  if (byMonth.size) {
    let cursor = d(Array.from(byMonth.keys()).sort()[0] + '-01')
    const end = startOfMonth(today())
    while (cursor <= end) {
      monthly.labels.push(format(cursor, "MMM ''yy"))
      monthly.data.push(round2(byMonth.get(format(cursor, 'yyyy-MM')) ?? 0))
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
    }
  }

  const weekly = { labels: [] as string[], data: [] as number[] }
  if (byWeek.size) {
    let cursor = d(Array.from(byWeek.keys()).sort()[0])
    const end = startOfISOWeek(today())
    while (cursor <= end) {
      weekly.labels.push(format(cursor, 'MMM d'))
      weekly.data.push(round2(byWeek.get(iso(cursor)) ?? 0))
      cursor = addDays(cursor, 7)
    }
  }

  // running total
  const paidByDay = new Map<string, number>()
  const receivedByDay = new Map<string, number>()
  for (const p of myPayments) addTo(paidByDay, m.sessionById.get(p.payment_session_id)!.date, m.amount(p))
  for (const a of myAttendance) addTo(receivedByDay, m.sessionById.get(a.payment_session_id)!.date, m.price(a.payment_session_id))

  const firstDay = [...paidByDay.keys(), ...receivedByDay.keys()].sort()[0]
  const cumulative: {
    labels: string[]
    paid: number[]
    net: number[]
    marks: (Mark | null)[]
    rise: Move | null
    fall: Move | null
  } = { labels: [], paid: [], net: [], marks: [], rise: null, fall: null }

  if (firstDay) {
    // only days when somebody had a coffee: days nobody played are left out of the chart
    const playedDays = Array.from(new Set(m.sessions.map((s) => s.date).filter((day) => day >= firstDay))).sort()

    const rank: Record<Mark, number> = { joined: 1, paid_with: 2, paid_alone: 3 }
    const markFor = new Map<string, Mark>()
    for (const s of m.sessions) {
      const pays = m.paymentsBySession.get(s.id) ?? []
      const att = m.attendeesBySession.get(s.id) ?? []
      const iPaid = pays.some((p) => p.user_id === me)
      const iJoined = att.some((a) => a.user_id === me)
      if (!iPaid && !iJoined) continue
      const mark: Mark = iPaid ? (pays.length === 1 ? 'paid_alone' : 'paid_with') : 'joined'
      const cur = markFor.get(s.date)
      if (!cur || rank[mark] > rank[cur]) markFor.set(s.date, mark) // several sessions in a day: keep the strongest
    }

    let sumPaid = 0
    let balance = 0
    for (const day of playedDays) {
      sumPaid += paidByDay.get(day) ?? 0
      balance += (receivedByDay.get(day) ?? 0) - (paidByDay.get(day) ?? 0)
      cumulative.labels.push(format(d(day), 'dd MMM yyyy'))
      cumulative.paid.push(round2(sumPaid))
      cumulative.net.push(round2(balance))
      cumulative.marks.push(markFor.get(day) ?? null)
    }
    const { rise, fall } = bestMoves(cumulative.net)
    cumulative.rise = rise
    cumulative.fall = fall
  }

  return {
    totalPaid,
    sessionsJoined,
    sessionsPaid,
    averagePerPay,
    payRatio,
    netBalance,
    monthly,
    weekly,
    cumulative,
    streaks: freeRideRuns(m, me),
    heatmap: myHeatmap(m, me),
    lucky: luckyDays(m, me),
    recent: recentSessions(m, me),
  }
}

export type HeatStatus = 'paid_alone' | 'paid_with' | 'joined' | 'absent' | 'none'

function myHeatmap(m: Model, me: number) {
  const { start, end } = heatRange(m)
  const rank: Record<HeatStatus, number> = { none: 0, absent: 1, joined: 2, paid_with: 3, paid_alone: 4 }
  const status = new Map<string, HeatStatus>()
  const a = iso(start)
  const b = iso(end)
  for (const s of m.sessions) {
    if (s.date < a || s.date > b) continue
    const pays = m.paymentsBySession.get(s.id) ?? []
    const att = m.attendeesBySession.get(s.id) ?? []
    // same colours as the calendar: paid alone / paid with others / joined / wasn't there
    const mark: HeatStatus = pays.some((p) => p.user_id === me)
      ? pays.length === 1
        ? 'paid_alone'
        : 'paid_with'
      : att.some((x) => x.user_id === me)
        ? 'joined'
        : 'absent'
    const cur = status.get(s.date)
    if (!cur || rank[mark] > rank[cur]) status.set(s.date, mark)
  }
  return heatGrid<{ status: HeatStatus }>(start, end, (day) => ({ status: status.get(day) ?? 'none' }))
}

/**
 * Pay rate per weekday (Mon-Fri): of the coffees I joined on that weekday, how many did I pay for.
 * The lucky day is the weekday with the lowest pay rate (needs a few coffees to count).
 */
function luckyDays(m: Model, me: number) {
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
  const joined = [0, 0, 0, 0, 0]
  const paid = [0, 0, 0, 0, 0]
  for (const s of m.sessions) {
    if (!(m.attendeesBySession.get(s.id) ?? []).some((a) => a.user_id === me)) continue
    const dow = getISODay(d(s.date))
    if (dow > 5) continue // weekends excluded
    joined[dow - 1]++
    if ((m.paymentsBySession.get(s.id) ?? []).some((p) => p.user_id === me)) paid[dow - 1]++
  }
  const minJoins = 3
  const days = names.map((name, i) => ({
    name,
    joined: joined[i],
    paid: paid[i],
    pct: joined[i] > 0 ? Math.round((paid[i] / joined[i]) * 100) : (null as number | null),
    enough: joined[i] >= minJoins,
  }))
  const pick = (pool: typeof days) => {
    const sorted = [...pool].sort((a, b) => (a.pct! - b.pct!) || b.joined - a.joined)
    return sorted[0] ?? null
  }
  const lucky = pick(days.filter((x) => x.enough)) ?? pick(days.filter((x) => x.joined > 0))
  return { days, lucky: lucky ? lucky.name : null, minJoins }
}

function recentSessions(m: Model, me: number, limit = 5) {
  return m.sessions
    .filter((s) => (m.attendeesBySession.get(s.id) ?? []).some((a) => a.user_id === me))
    .slice()
    .reverse()
    .slice(0, limit)
}

// ──────────────────────────────────────────────────────────────── stats ──

export type SortKey = 'net' | 'amount' | 'times' | 'ratio'

interface LbRow {
  user_id: number
  name: string
  amount: number
  times: number
  ratio: number
  net: number
  archived: boolean
}

function leaderboardRow(m: Model, userId: number, before: string | null) {
  const keep = (sid: number) => before === null || m.sessionById.get(sid)!.date < before
  const pays = (m.paymentsByUser.get(userId) ?? []).filter((p) => keep(p.payment_session_id))
  const att = (m.attendeesByUser.get(userId) ?? []).filter((a) => keep(a.payment_session_id))
  const amountPaid = round2(sumBy(pays, (p) => m.amount(p)))
  const amountRecv = round2(sumBy(att, (a) => m.price(a.payment_session_id)))
  return {
    amount: amountPaid,
    times: pays.length,
    ratio: att.length > 0 ? round1((pays.length / att.length) * 100) : 0,
    net: round2(amountRecv - amountPaid),
  }
}

export function leaderboard(m: Model, sort: SortKey, showArchived: boolean) {
  const latest = m.sessions.length ? m.sessions.reduce((mx, s) => (s.date > mx ? s.date : mx), m.sessions[0].date) : null
  let rows: LbRow[] = m.users.map((u) => ({
    user_id: u.id,
    name: u.name,
    ...leaderboardRow(m, u.id, null),
    archived: u.status === 'archived',
  }))
  if (!showArchived) rows = rows.filter((r) => !r.archived)

  const prevByUser = new Map(m.users.map((u) => [u.id, leaderboardRow(m, u.id, latest)]))

  const order = <T extends { amount: number; times: number; ratio: number; net: number }>(c: T[]) => {
    const copy = [...c]
    switch (sort) {
      case 'times':
        return copy.sort((a, b) => b.times - a.times)
      case 'ratio':
        return copy.sort((a, b) => b.ratio - a.ratio)
      case 'net':
        return copy.sort((a, b) => a.net - b.net)
      default:
        return copy.sort((a, b) => b.amount - a.amount)
    }
  }

  const sorted = order(rows)
  const prevSorted = order(rows.map((r) => ({ user_id: r.user_id, ...prevByUser.get(r.user_id)! })))
  const prevRanks = new Map(prevSorted.map((r, i) => [r.user_id, i + 1]))

  return sorted.map((row, index) => ({
    ...row,
    rank_change: prevRanks.has(row.user_id) ? prevRanks.get(row.user_id)! - index - 1 : (null as number | null),
  }))
}

export function statsTotals(m: Model) {
  const totalSessions = m.sessions.length
  const totalSpent = sumBy(m.payments, (p) => m.amount(p))
  return {
    totalSessions,
    totalSpent,
    totalCoffees: m.attendees.length,
    averagePerSession: totalSessions > 0 ? round2(totalSpent / totalSessions) : 0,
  }
}

export function coffeeChart(m: Model) {
  const users = activeUsers(m)
  return {
    labels: users.map((u) => u.name),
    net_eur: users.map((u) => {
      const paid = sumBy(m.paymentsByUser.get(u.id) ?? [], (p) => m.amount(p))
      const recv = sumBy(m.attendeesByUser.get(u.id) ?? [], (a) => m.price(a.payment_session_id))
      return round2(recv - paid)
    }),
  }
}

export function streakChart(m: Model) {
  const users = activeUsers(m)
  const runs = users.map((u) => freeRideRuns(m, u.id))
  return { labels: users.map((u) => u.name), current: runs.map((r) => r.current), max: runs.map((r) => r.longest) }
}

export interface SwingPoint {
  v: number
  d: string | null
}
export interface SwingInfo {
  size: number
  from: SwingPoint
  to: SwingPoint
}

export function swingChart(m: Model) {
  const users = activeUsers(m)
  const rises: number[] = []
  const falls: number[] = []
  const current: number[] = []
  const riseInfo: (SwingInfo | null)[] = []
  const fallInfo: (SwingInfo | null)[] = []

  for (const u of users) {
    const att = new Set((m.attendeesByUser.get(u.id) ?? []).map((a) => a.payment_session_id))
    const pay = new Map((m.paymentsByUser.get(u.id) ?? []).map((p) => [p.payment_session_id, p.count]))
    let balance = 0
    let min: SwingPoint = { v: 0, d: null } // lowest point so far (for biggest rise)
    let max: SwingPoint = { v: 0, d: null } // highest point so far (for biggest fall)
    let rise: SwingInfo | null = null
    let fall: SwingInfo | null = null

    for (const s of m.sessions) {
      const price = m.price(s.id)
      const received = att.has(s.id) ? price : 0
      const spent = (pay.get(s.id) ?? 0) * price
      if (!received && !spent) continue
      balance += received - spent
      const point: SwingPoint = { v: round2(balance), d: format(d(s.date), 'dd MMM yyyy') }
      if (balance - min.v > (rise?.size ?? 0)) rise = { size: balance - min.v, from: min, to: point }
      if (max.v - balance > (fall?.size ?? 0)) fall = { size: max.v - balance, from: max, to: point }
      if (balance < min.v) min = point
      if (balance > max.v) max = point
    }
    rises.push(round2(rise?.size ?? 0))
    falls.push(fall && fall.size > 0 ? round2(-fall.size) : 0)
    current.push(round2(balance))
    riseInfo.push(rise)
    fallInfo.push(fall)
  }
  return { labels: users.map((u) => u.name), rises, falls, current, riseInfo, fallInfo }
}

export function userBalanceCharts(m: Model) {
  const users = activeUsers(m)
  const ids = new Set(users.map((u) => u.id))
  const paidBy = new Map<number, Map<string, number>>()
  const recvBy = new Map<number, Map<string, number>>()
  const bump = (store: Map<number, Map<string, number>>, uid: number, day: string, v: number) => {
    let inner = store.get(uid)
    if (!inner) store.set(uid, (inner = new Map()))
    addTo(inner, day, v)
  }
  let first: string | null = null
  const see = (day: string) => {
    if (first === null || day < first) first = day
  }
  for (const p of m.payments) {
    if (!ids.has(p.user_id)) continue
    const day = m.sessionById.get(p.payment_session_id)!.date
    bump(paidBy, p.user_id, day, m.amount(p))
    see(day)
  }
  for (const a of m.attendees) {
    if (!ids.has(a.user_id)) continue
    const day = m.sessionById.get(a.payment_session_id)!.date
    bump(recvBy, a.user_id, day, m.price(a.payment_session_id))
    see(day)
  }
  if (first === null) return { labels: [] as string[], users: [] as { name: string; now: number; net: number[]; rise: Move | null; fall: Move | null }[] }

  // one point per calendar day, from the first coffee until today (evenly scaled date axis)
  const keys: string[] = []
  const labels: string[] = []
  const end = today()
  for (let cursor = d(first); cursor <= end; cursor = addDays(cursor, 1)) {
    keys.push(iso(cursor))
    labels.push(format(cursor, 'dd MMM yyyy'))
  }

  const cards = users.map((u) => {
    const paid = paidBy.get(u.id)
    const recv = recvBy.get(u.id)
    let balance = 0
    const net = keys.map((k) => {
      balance += (recv?.get(k) ?? 0) - (paid?.get(k) ?? 0)
      return round2(balance)
    })
    const { rise, fall } = bestMoves(net)
    return { name: u.name, now: net[net.length - 1] || 0, net, rise, fall }
  })
  return { labels, users: cards }
}

/**
 * Attendance heatmap: how many different members joined a coffee on each day (1-10 range in 5 colour steps, 10+ is the greenest).
 */
export function attendanceHeatmap(m: Model) {
  const { start, end } = heatRange(m)
  const a = iso(start)
  const b = iso(end)
  const perDay = new Map<string, Set<number>>()
  const joinsByMonth = new Map<string, number>()
  for (const at of m.attendees) {
    const day = m.sessionById.get(at.payment_session_id)!.date
    if (day < a || day > b) continue
    let set = perDay.get(day)
    if (!set) perDay.set(day, (set = new Set()))
    set.add(at.user_id)
    addTo(joinsByMonth, day.slice(0, 7), 1)
  }
  const grid = heatGrid<{ count: number; level: number }>(start, end, (day) => {
    const count = perDay.get(day)?.size ?? 0
    // 0 = nobody, then 1-2, 3-4, 5-6, 7-8, 9-10 members -> levels 1..5; more than 10 stays the greenest
    return { count, level: count === 0 ? 0 : Math.min(5, Math.ceil(count / 2)) }
  })
  // month with the most people joining (total joins across all its coffees)
  let busiest: { label: string; joins: number } | null = null
  const entries = Array.from(joinsByMonth.entries()).sort((x, y) => y[1] - x[1] || y[0].localeCompare(x[0]))
  if (entries.length) busiest = { label: format(d(entries[0][0] + '-01'), 'MMMM yyyy'), joins: entries[0][1] }
  return { ...grid, busiest }
}

export function worstPeriods(m: Model) {
  const users = activeUsers(m)
  const now = today()
  const currentMonth = format(now, 'yyyy-MM')
  const currentWeek = `${getISOWeekYear(now)}-${getISOWeek(now)}`

  const out = {
    labels: users.map((u) => u.name),
    worstMonths: [] as number[],
    worstWeeks: [] as number[],
    worstMonthLabels: [] as (string | null)[],
    worstWeekLabels: [] as (string | null)[],
    currentMonths: [] as number[],
    currentWeeks: [] as number[],
  }

  for (const u of users) {
    const byMonth = new Map<string, number>()
    const byWeek = new Map<string, number>()
    for (const p of m.paymentsByUser.get(u.id) ?? []) {
      const date = d(m.sessionById.get(p.payment_session_id)!.date)
      addTo(byMonth, format(date, 'yyyy-MM'), m.amount(p))
      addTo(byWeek, `${getISOWeekYear(date)}-${getISOWeek(date)}`, m.amount(p))
    }
    const top = (map: Map<string, number>) => Array.from(map.entries()).sort((a, b) => b[1] - a[1])[0]
    const wm = top(byMonth)
    const ww = top(byWeek)
    out.worstMonths.push(wm ? round2(wm[1]) : 0)
    out.worstMonthLabels.push(wm ? format(d(wm[0] + '-01'), 'MMM yyyy') : null)
    out.worstWeeks.push(ww ? round2(ww[1]) : 0)
    out.worstWeekLabels.push(ww ? `Week ${ww[0].split('-')[1]}, ${ww[0].split('-')[0]}` : null)
    out.currentMonths.push(round2(byMonth.get(currentMonth) ?? 0))
    out.currentWeeks.push(round2(byWeek.get(currentWeek) ?? 0))
  }
  return out
}

// ──────────────────────────────────────────────────────────────── replay ──

export interface ReplayFrame {
  date: string
  values: number[]
  deltas: number[]
  paid: { name: string; amount: number }[]
  guests: number
}

/** Frame-by-frame history of everyone's net balance (received - paid), one frame per coffee day. */
export function replayData(m: Model) {
  const users = activeUsers(m)
  const index = new Map(users.map((u, i) => [u.id, i]))
  const byDay = new Map<string, typeof m.sessions>()
  for (const s of m.sessions) {
    const list = byDay.get(s.date)
    if (list) list.push(s)
    else byDay.set(s.date, [s])
  }
  let balances = users.map(() => 0)
  const frames: ReplayFrame[] = []
  for (const day of Array.from(byDay.keys()).sort()) {
    const before = [...balances]
    const paid = new Map<number, number>()
    let guests = 0
    for (const s of byDay.get(day)!) {
      const price = m.price(s.id)
      for (const a of m.attendeesBySession.get(s.id) ?? []) {
        guests++
        const i = index.get(a.user_id)
        if (i !== undefined) balances[i] += price
      }
      for (const p of m.paymentsBySession.get(s.id) ?? []) {
        const amount = p.count * price
        const i = index.get(p.user_id)
        if (i !== undefined) balances[i] -= amount
        paid.set(p.user_id, (paid.get(p.user_id) ?? 0) + amount)
      }
    }
    frames.push({
      date: format(d(day), 'EEE, MMM d, yyyy'),
      values: balances.map(round2),
      deltas: balances.map((v, i) => round2(v - before[i])),
      paid: Array.from(paid.entries()).map(([uid, amount]) => ({ name: m.userById.get(uid)?.name ?? 'Someone', amount: round2(amount) })),
      guests,
    })
  }
  return { users: users.map((u) => ({ id: u.id, name: u.name })), frames }
}

export { endOfISOWeek, startOfISOWeek }
