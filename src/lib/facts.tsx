import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { addDays, endOfISOWeek, format, getISODay, startOfISOWeek } from 'date-fns'
import type { Model } from './model'
import { d, iso, nf, plural, round2, signedEuro, today } from './format'
import { replayData } from './stats'

export interface Fact {
  icon: string
  title: string
  color: string
  name?: string
  wide?: boolean
  meta?: boolean
  body: ReactNode
}

const linkCls = 'underline decoration-dotted hover:decoration-solid'

function Price({ amount }: { amount: number }) {
  return (
    <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 px-1 py-0.5 rounded text-[0.75em]">
      €{nf(round2(amount))}
    </span>
  )
}

function MonthLink({ date }: { date: Date }) {
  return (
    <Link to={`/payments?year=${date.getFullYear()}&month=${date.getMonth() + 1}`} className={linkCls}>
      {format(date, 'MMM yyyy')}
    </Link>
  )
}

function DateLink({ date }: { date: Date }) {
  return (
    <Link to={`/payments?year=${date.getFullYear()}&month=${date.getMonth() + 1}&day=${date.getDate()}`} className={linkCls}>
      {format(date, 'MMM d, yyyy')}
    </Link>
  )
}

const sameMonth = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth()

function When({ start, end }: { start: Date; end: Date }) {
  return sameMonth(start, end) ? (
    <MonthLink date={start} />
  ) : (
    <>
      <MonthLink date={start} /> – <MonthLink date={end} />
    </>
  )
}

interface Streak {
  user: { id: number; name: string }
  len: number
  amt: number
  start: string
  end: string
}

function StreakList({ streaks, suffix }: { streaks: Streak[]; suffix?: string }) {
  // group per user keeping the incoming order of first appearance
  const groups = new Map<number, Streak[]>()
  for (const s of streaks) {
    const g = groups.get(s.user.id)
    if (g) g.push(s)
    else groups.set(s.user.id, [s])
  }
  const entry = (s: Streak) => (
    <>
      <When start={d(s.start)} end={d(s.end)} /> · <Price amount={s.amt} />
      {suffix}
    </>
  )
  return (
    <ul className="mt-2 space-y-1.5 list-none">
      {Array.from(groups.values()).map((g) =>
        g.length > 1 ? (
          <li key={g[0].user.id} className="flex flex-col gap-0.5">
            <div className="flex items-baseline gap-2">
              <strong>{g[0].user.name}</strong>
              <span className="text-zinc-400 text-xs">({g.length}×)</span>
            </div>
            <ul className="mt-0.5 space-y-0.5">
              {g.map((s, i) => (
                <li key={i} className="text-zinc-400 text-xs ml-3 list-none">
                  {entry(s)}
                </li>
              ))}
            </ul>
          </li>
        ) : (
          <li key={g[0].user.id} className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
            <strong>{g[0].user.name}</strong>
            <span className="text-zinc-400 text-xs">{entry(g[0])}</span>
          </li>
        ),
      )}
    </ul>
  )
}

/** the single biggest personal record rise or fall (net balance) that is still in progress as of the latest coffee day */
function currentSwing(m: Model) {
  const data = replayData(m)
  const frames = data.frames
  const last = frames.length - 1
  if (last < 1) return null
  type Swing = { type: 'rise' | 'fall'; name: string; size: number; from: number; to: number; since: string }
  const found: Swing[] = []

  data.users.forEach((user, k) => {
    // index -1 is the starting balance of 0 before the first coffee day
    let minI = -1
    let maxI = -1
    let minV = 0
    let maxV = 0
    let rise = { size: 0, from: 0, to: 0, at: -1, end: -1 }
    let fall = { size: 0, from: 0, to: 0, at: -1, end: -1 }
    frames.forEach((frame, i) => {
      const v = frame.values[k]
      if (v - minV > rise.size) rise = { size: v - minV, from: minV, to: v, at: minI, end: i }
      if (maxV - v > fall.size) fall = { size: maxV - v, from: maxV, to: v, at: maxI, end: i }
      if (v < minV) {
        minV = v
        minI = i
      }
      if (v > maxV) {
        maxV = v
        maxI = i
      }
    })
    for (const [type, move] of [['rise', rise], ['fall', fall]] as const) {
      if (move.size <= 0 || move.end !== last) continue
      found.push({ type, name: user.name, size: round2(move.size), from: move.from, to: move.to, since: move.at < 0 ? 'the very start' : frames[move.at].date })
    }
  })
  // the single biggest one (first wins on a tie)
  return found.reduce<Swing | null>((best, x) => (best === null || x.size > best.size ? x : best), null)
}

export function buildFacts(m: Model): Fact[] {
  const facts: Fact[] = []
  const all = [...m.users].sort((a, b) => a.id - b.id)
  const active = all.filter((u) => u.status === 'active')
  const archived = all.filter((u) => u.status === 'archived')

  const attended = (id: number) => (m.attendeesByUser.get(id) ?? []).length
  const paidCount = (id: number) => (m.paymentsByUser.get(id) ?? []).length
  const paidAmount = (id: number) => round2((m.paymentsByUser.get(id) ?? []).reduce((s, p) => s + m.amount(p), 0))
  const recvAmount = (id: number) => round2((m.attendeesByUser.get(id) ?? []).reduce((s, a) => s + m.price(a.payment_session_id), 0))

  const maxBy = <T,>(list: T[], f: (x: T) => number): T | undefined => {
    let best: T | undefined
    let bv = -Infinity
    for (const x of list) {
      const v = f(x)
      if (v > bv) {
        bv = v
        best = x
      }
    }
    return best
  }
  const minBy = <T,>(list: T[], f: (x: T) => number) => maxBy(list, (x) => -f(x))

  // Most attending active user
  if (active.length > 1) {
    const top = maxBy(active, (u) => attended(u.id))!
    const n = attended(top.id)
    if (n > 0) facts.push({ icon: '☕', title: 'Most Loyal', color: 'amber', name: top.name, body: `${n} ${plural('session', n)} attended` })
  }

  // Least attending active user (among those who showed up at all)
  if (active.length > 1) {
    const bottom = minBy(active.filter((u) => attended(u.id) > 0), (u) => attended(u.id))
    if (bottom) {
      const n = attended(bottom.id)
      facts.push({ icon: '👻', title: 'Ghost Award', color: 'zinc', name: bottom.name, body: `${n} ${plural('session', n)} attended` })
    }
  }

  // Archived user who left with a net positive (got more coffee than they paid for)
  const escaped = maxBy(
    archived.map((u) => ({ name: u.name, net: round2(recvAmount(u.id) - paidAmount(u.id)) })).filter((x) => x.net > 0),
    (x) => x.net,
  )
  if (escaped) {
    facts.push({ icon: '🏃', title: 'Clean Getaway', color: 'emerald', name: escaped.name, body: <><Price amount={escaped.net} /> of free coffee, never repaid</> })
  }

  // Active user who has never paid once
  const neverPaid = maxBy(active.filter((u) => paidCount(u.id) === 0 && attended(u.id) > 0), (u) => attended(u.id))
  if (neverPaid) {
    const n = attended(neverPaid.id)
    facts.push({ icon: '🪂', title: 'Free Rider', color: 'orange', name: neverPaid.name, body: `${n} ${plural('session', n)} attended, €0 paid` })
  }

  // Biggest single round
  const bigRound = maxBy(m.payments, (p) => m.amount(p))
  if (bigRound) {
    const session = m.sessionById.get(bigRound.payment_session_id)!
    facts.push({
      icon: '💸',
      title: 'Biggest Round',
      color: 'red',
      name: m.userById.get(bigRound.user_id)?.name,
      body: (
        <>
          {bigRound.count} {plural('coffee', bigRound.count)} in one round · <Price amount={round2(m.amount(bigRound))} /> at {m.barById.get(session.bar_id)?.name} on <DateLink date={d(session.date)} />
        </>
      ),
    })
  }

  // Highest amount paid by any user in a single calendar month / week
  const monthly = new Map<string, { userId: number; month: Date; amount: number }>()
  const weekly = new Map<string, { userId: number; ws: Date; we: Date; amount: number }>()
  for (const p of m.payments) {
    const date = d(m.sessionById.get(p.payment_session_id)!.date)
    const mk = `${p.user_id}|${format(date, 'yyyy-MM')}`
    const wk = `${p.user_id}|${format(date, 'RRRR-II')}`
    const me = monthly.get(mk) ?? { userId: p.user_id, month: new Date(date.getFullYear(), date.getMonth(), 1), amount: 0 }
    me.amount += m.amount(p)
    monthly.set(mk, me)
    const we = weekly.get(wk) ?? { userId: p.user_id, ws: startOfISOWeek(date), we: endOfISOWeek(date), amount: 0 }
    we.amount += m.amount(p)
    weekly.set(wk, we)
  }
  const worstMonth = maxBy(Array.from(monthly.values()), (x) => x.amount)
  if (worstMonth && worstMonth.amount > 0) {
    facts.push({ icon: '📅', title: 'Worst Month', color: 'purple', name: m.userById.get(worstMonth.userId)?.name, body: <><Price amount={worstMonth.amount} /> paid in <MonthLink date={worstMonth.month} /></> })
  }
  const worstWeek = maxBy(Array.from(weekly.values()), (x) => x.amount)
  if (worstWeek && worstWeek.amount > 0) {
    const { ws, we } = worstWeek
    facts.push({
      icon: '📆',
      title: 'Worst Week',
      color: 'fuchsia',
      name: m.userById.get(worstWeek.userId)?.name,
      body: (
        <>
          <Price amount={worstWeek.amount} /> paid in the week of{' '}
          <Link to={`/payments?year=${ws.getFullYear()}&month=${ws.getMonth() + 1}`} className={linkCls}>
            {format(ws, 'MMM d')} – {format(we, 'MMM d, yyyy')}
          </Link>
        </>
      ),
    })
  }

  // Session with the most attendees
  const biggest = maxBy([...m.sessions].sort((a, b) => a.id - b.id), (s) => (m.attendeesBySession.get(s.id) ?? []).length)
  if (biggest && (m.attendeesBySession.get(biggest.id) ?? []).length > 0) {
    const count = (m.attendeesBySession.get(biggest.id) ?? []).length
    const pays = m.paymentsBySession.get(biggest.id) ?? []
    const total = round2(pays.reduce((s, p) => s + p.count * m.price(biggest.id), 0))
    const payers = pays.map((p) => m.userById.get(p.user_id)?.name).join(', ')
    facts.push({
      icon: '🏟️',
      title: 'Biggest Turnout',
      color: 'blue',
      name: m.barById.get(biggest.bar_id)?.name,
      body: (
        <>
          {count} {plural('person', count)} on <DateLink date={d(biggest.date)} /> · <Price amount={total} /> paid ({payers})
        </>
      ),
    })
  }

  // ── streaks ──
  const sessions = m.sessions // date, time, id
  const sessionsByDate = new Map<string, typeof sessions>()
  for (const s of sessions) {
    const l = sessionsByDate.get(s.date)
    if (l) l.push(s)
    else sessionsByDate.set(s.date, [s])
  }
  const playedDays = Array.from(sessionsByDate.keys()).sort()

  // Longest streak of consecutive played days where user paid
  const dayStreaks: Streak[] = []
  for (const u of active) {
    const paidMap = new Map((m.paymentsByUser.get(u.id) ?? []).map((p) => [p.payment_session_id, p]))
    const paidDates = new Set<string>()
    for (const s of sessions) if (paidMap.has(s.id)) paidDates.add(s.date)
    let run = 0
    let runAmt = 0
    let runStart: string | null = null
    let runEnd: string | null = null
    const close = () => {
      if (run >= 2) dayStreaks.push({ user: u, len: run, amt: runAmt, start: runStart!, end: runEnd! })
      run = 0
      runAmt = 0
      runStart = null
      runEnd = null
    }
    for (const day of playedDays) {
      if (paidDates.has(day)) {
        const dayAmt = (sessionsByDate.get(day) ?? []).reduce((s, x) => {
          const p = paidMap.get(x.id)
          return s + (p ? m.amount(p) : 0)
        }, 0)
        if (run === 0) runStart = day
        run++
        runAmt += dayAmt
        runEnd = day
      } else close()
    }
    close()
  }

  // top 2 tiers by length (longest first); inside a tier users ordered by (number of streaks, total amount)
  const lens = Array.from(new Set(dayStreaks.map((s) => s.len))).sort((a, b) => b - a).slice(0, 2)
  for (const len of lens) {
    const tier = dayStreaks.filter((s) => s.len === len).sort((a, b) => b.amt - a.amt)
    const byUser = new Map<number, Streak[]>()
    for (const s of tier) byUser.set(s.user.id, [...(byUser.get(s.user.id) ?? []), s])
    const ordered = Array.from(byUser.values())
      .sort((a, b) => b.length - a.length || b.reduce((s, x) => s + x.amt, 0) - a.reduce((s, x) => s + x.amt, 0))
      .flat()
    facts.push({
      icon: '🔥',
      title: 'Streak Club',
      color: 'orange',
      wide: true,
      body: (
        <>
          <strong>{len} days in a row</strong>
          <StreakList streaks={ordered} />
        </>
      ),
    })
  }

  // Longest consecutive attended-and-paid streak per user (all occurrences)
  const consec: Streak[] = []
  for (const u of active) {
    const att = new Set((m.attendeesByUser.get(u.id) ?? []).map((a) => a.payment_session_id))
    const paidMap = new Map((m.paymentsByUser.get(u.id) ?? []).map((p) => [p.payment_session_id, p]))
    let run = 0
    let runAmt = 0
    let runStart: string | null = null
    let runEnd: string | null = null
    for (const s of sessions.filter((x) => att.has(x.id))) {
      const p = paidMap.get(s.id)
      if (p) {
        if (run === 0) runStart = s.date
        run++
        runAmt += m.amount(p)
        runEnd = s.date
      } else {
        if (run >= 2) consec.push({ user: u, len: run, amt: runAmt, start: runStart!, end: runEnd! })
        run = 0
        runAmt = 0
        runStart = null
        runEnd = null
      }
    }
    if (run >= 2) consec.push({ user: u, len: run, amt: runAmt, start: runStart!, end: runEnd! })
  }
  if (consec.length) {
    const top = Math.max(...consec.map((s) => s.len))
    const topStreaks = consec.filter((s) => s.len === top).sort((a, b) => b.amt - a.amt)
    facts.push({
      icon: '😤',
      title: 'Perfect Attendance',
      color: 'emerald',
      wide: true,
      body: (
        <>
          <strong>{top} sessions straight, always paid</strong>
          <StreakList streaks={topStreaks} />
        </>
      ),
    })
  }

  // Longest consecutive free-ride streak (attended but never paid) per user
  const free: Streak[] = []
  for (const u of active) {
    const att = new Set((m.attendeesByUser.get(u.id) ?? []).map((a) => a.payment_session_id))
    const paid = new Set((m.paymentsByUser.get(u.id) ?? []).map((p) => p.payment_session_id))
    let run = 0
    let runAmt = 0
    let maxRun = 0
    let maxAmt = 0
    let runStart: string | null = null
    let maxStart: string | null = null
    let maxEnd: string | null = null
    for (const s of sessions.filter((x) => att.has(x.id))) {
      if (!paid.has(s.id)) {
        if (run === 0) runStart = s.date
        run++
        runAmt += m.price(s.id)
        if (run > maxRun) {
          maxRun = run
          maxAmt = runAmt
          maxStart = runStart
          maxEnd = s.date
        }
      } else {
        run = 0
        runAmt = 0
        runStart = null
      }
    }
    if (maxRun >= 2) free.push({ user: u, len: maxRun, amt: maxAmt, start: maxStart!, end: maxEnd! })
  }
  if (free.length) {
    const top = Math.max(...free.map((s) => s.len))
    const riders = free.filter((s) => s.len === top)
    facts.push({
      icon: '🛋️',
      title: 'Freeloader Streak',
      color: 'zinc',
      wide: true,
      body: (
        <>
          <strong>{top} sessions straight, never paid</strong>
          <ul className="mt-2 space-y-1.5 list-none">
            {riders.map((s) => (
              <li key={s.user.id} className="flex flex-col sm:flex-row sm:items-baseline sm:gap-2">
                <strong>{s.user.name}</strong>
                <span className="text-zinc-400 text-xs">
                  <When start={d(s.start)} end={d(s.end)} /> · <Price amount={s.amt} /> of free coffee
                </span>
              </li>
            ))}
          </ul>
        </>
      ),
    })
  }

  // Longest run of working days (Mon-Fri) with at least one coffee; weekends neither count nor break the run
  if (playedDays.length) {
    const played = new Set(playedDays)
    const first = d(playedDays[0])
    const end = today()
    let best = { len: 0, start: null as Date | null, end: null as Date | null }
    let run = 0
    let runFrom: Date | null = null
    for (let c = first; c <= end; c = addDays(c, 1)) {
      if (getISODay(c) > 5) continue
      if (played.has(iso(c))) {
        run++
        runFrom ??= c
        if (run > best.len) best = { len: run, start: runFrom, end: c }
      } else {
        run = 0
        runFrom = null
      }
    }
    if (best.len >= 2) {
      const lastPlayed = playedDays[playedDays.length - 1]
      const ongoing = run === best.len && iso(best.end!) === lastPlayed && run > 0
      facts.push({
        icon: '📅',
        title: 'Every Single Day',
        color: 'amber',
        body: (
          <>
            <strong>{best.len} working days in a row</strong> with coffee, weekends not counted.
            <br />
            <span className="text-zinc-400 text-xs">
              <DateLink date={best.start!} /> – <DateLink date={best.end!} />
              {ongoing ? ' · still going!' : ''}
            </span>
          </>
        ),
      })
    }
  }

  const swing = currentSwing(m)
  if (swing) {
    const rising = swing.type === 'rise'
    facts.unshift({
      icon: rising ? '🚀' : '📉',
      title: rising ? 'Record Run, Right Now' : 'Record Slide, Right Now',
      color: rising ? 'emerald' : 'red',
      name: swing.name,
      body: (
        <>
          Their biggest {rising ? 'climb' : 'drop'} ever is happening <strong>right now</strong>:{' '}
          <strong>
            {rising ? '+' : '-'}€{nf(swing.size)}
          </strong>{' '}
          since {swing.since} ({signedEuro(swing.from)} → {signedEuro(swing.to)}).
        </>
      ),
    })
  }

  const rows = m.users.length + m.bars.length + m.sessions.length + m.attendees.length + m.payments.length
  facts.push({
    icon: '🤓',
    title: 'Behind the Scenes',
    color: 'slate',
    meta: true,
    body: `${nf(rows, 0)} rows crunched right here in your browser, 0 servers harmed`,
  })

  return facts
}

