import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { addDays, addMonths, endOfMonth, format, getISODay, startOfMonth, subDays } from 'date-fns'
import { useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { supabase } from '../lib/supabase'
import { d, iso, nf, plural, today } from '../lib/format'
import type { Session } from '../lib/types'
import { Badge, Button, Heading, Loading, Modal, Text, cx, confirmAction, useToast } from '../components/ui'
import { Icon } from '../components/icons'
import { PaymentForm } from '../components/PaymentForm'

type Role = 'alone' | 'with' | 'joined' | 'none'

export default function Payments() {
  const { model, refresh, loading } = useData()
  const { profile, isAdmin } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()

  const now = today()
  const year = Number(params.get('year')) || now.getFullYear()
  const month = Number(params.get('month')) || now.getMonth() + 1
  const highlightDay = Number(params.get('day')) || 0

  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [dayOpen, setDayOpen] = useState(false)
  const [createDate, setCreateDate] = useState<string | null>(null)
  const [editId, setEditId] = useState<number | null>(null)

  const me = profile?.id ?? -1
  const current = new Date(year, month - 1, 1)

  const goMonth = (delta: number) => {
    const next = addMonths(current, delta)
    setParams({ year: String(next.getFullYear()), month: String(next.getMonth() + 1) })
  }

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, Session[]>()
    if (!model) return map
    const prefix = format(current, 'yyyy-MM')
    for (const s of model.sessions) {
      if (!s.date.startsWith(prefix)) continue
      const list = map.get(s.date)
      if (list) list.push(s)
      else map.set(s.date, [s])
    }
    return map
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, year, month])

  const calendarDays = useMemo(() => {
    const start = startOfMonth(current)
    const end = endOfMonth(current)
    const days: (Date | null)[] = []
    const padStart = getISODay(start) - 1
    for (let i = 0; i < padStart; i++) days.push(null)
    for (let c = start; c <= end; c = addDays(c, 1)) days.push(c)
    return days
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month])

  if (loading || !model) return <Loading />

  const roleOf = (s: Session): Role => {
    const pays = model.paymentsBySession.get(s.id) ?? []
    const joined = (model.attendeesBySession.get(s.id) ?? []).some((a) => a.user_id === me)
    const iPaid = pays.some((p) => p.user_id === me)
    if (iPaid && pays.length === 1) return 'alone'
    if (iPaid && pays.length > 1) return 'with'
    if (joined && !iPaid) return 'joined'
    return 'none'
  }

  const dot = { alone: 'bg-red-500', with: 'bg-orange-400', joined: 'bg-emerald-500', none: 'bg-zinc-400' }
  const cardColor = {
    alone: 'border-red-400 bg-red-50 dark:bg-red-950/30',
    with: 'border-orange-400 bg-orange-50 dark:bg-orange-950/30',
    joined: 'border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30',
    none: 'border-zinc-300 bg-zinc-50 dark:bg-zinc-800',
  }

  const cutoff = iso(subDays(now, 7))
  const isLocked = (s: Session) => !isAdmin && s.date < cutoff

  const selectedSessions = selectedDate ? (sessionsByDate.get(selectedDate) ?? []) : []

  const selectDay = (date: string) => {
    setSelectedDate(date)
    setDayOpen(true)
  }
  const openCreateForDay = (date: string) => {
    setDayOpen(false)
    setCreateDate(date)
  }
  const openEdit = (id: number) => {
    const s = model.sessionById.get(id)
    if (!s || isLocked(s)) return
    setDayOpen(false)
    setEditId(id)
  }
  const deleteSession = async (id: number) => {
    if (!isAdmin) return
    if (!confirmAction('Delete this payment session?')) return
    const { error } = await supabase.from('payment_sessions').delete().eq('id', id)
    if (error) return toast(error.message, 'danger')
    await refresh()
    if (selectedDate && (model.sessions.filter((s) => s.date === selectedDate && s.id !== id)).length === 0) setDayOpen(false)
  }

  const sessionEntries = Array.from(sessionsByDate.entries()).sort((a, b) => a[0].localeCompare(b[0]))

  return (
    <div className="flex flex-col gap-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Heading size="xl">Payments</Heading>
        <Button icon="plus" variant="primary" onClick={() => setCreateDate(iso(now))}>
          New Payment
        </Button>
      </div>

      {/* Month navigation */}
      <div className="flex items-center justify-between">
        <Button icon="chevron-left" onClick={() => goMonth(-1)} />
        <Heading size="lg" className="text-center">
          {format(current, 'MMMM yyyy')}
        </Heading>
        <Button icon="chevron-right" onClick={() => goMonth(1)} />
      </div>

      {/* Calendar */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
        <div className="grid grid-cols-7 border-b border-zinc-200 dark:border-zinc-700">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
            <div key={day} className="py-2 text-center text-xs font-semibold text-zinc-500 uppercase tracking-wide">
              <span className="hidden sm:inline">{day}</span>
              <span className="sm:hidden">{day.slice(0, 1)}</span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {calendarDays.map((day, idx) => (
            <DayCell
              key={idx}
              day={day}
              sessions={day ? (sessionsByDate.get(iso(day)) ?? []) : []}
              todayDate={now}
              highlighted={Boolean(day && highlightDay && day.getDate() === highlightDay)}
              roleOf={roleOf}
              dot={dot}
              cardColor={cardColor}
              onClick={(date, has) => (has ? selectDay(date) : openCreateForDay(date))}
            />
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-zinc-500">
        <div className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-red-500 shrink-0"></span> You paid alone</div>
        <div className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-orange-400 shrink-0"></span> You paid with others</div>
        <div className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-emerald-500 shrink-0"></span> You joined, didn't pay</div>
        <div className="flex items-center gap-1.5"><span className="size-3 rounded-full bg-zinc-400 shrink-0"></span> You weren't there</div>
      </div>

      {/* Mobile session list */}
      <div className="flex flex-col gap-3 md:hidden">
        {sessionEntries.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-6 text-center text-zinc-400 text-sm">No payments this month.</div>
        ) : (
          sessionEntries.map(([dateStr, daySessions]) => {
            const date = d(dateStr)
            const isToday = iso(date) === iso(now)
            return (
              <div
                key={dateStr}
                onClick={() => selectDay(dateStr)}
                className="relative rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden cursor-pointer hover:border-zinc-400 dark:hover:border-zinc-500"
              >
                <div className={cx('flex items-center gap-3 px-4 py-2', isToday ? 'bg-blue-500 text-white' : 'bg-zinc-100 dark:bg-zinc-800')}>
                  <span className="text-2xl font-bold leading-none">{date.getDate()}</span>
                  <div className="flex flex-col flex-1">
                    <span className="text-sm font-semibold">{format(date, 'EEEE')}</span>
                    <span className="text-xs opacity-75">{format(date, 'MMM yyyy')}</span>
                  </div>
                  <Icon name="chevron-right" variant="mini" className="size-4 opacity-50" />
                </div>
                <div className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-700">
                  {daySessions.map((s) => (
                    <div key={s.id} className="px-4 py-3 flex flex-col gap-2 bg-white dark:bg-zinc-900">
                      {(model.paymentsBySession.get(s.id) ?? []).map((p) => (
                        <div key={p.id} className="flex items-center justify-between text-sm">
                          <span className="font-semibold text-zinc-800 dark:text-zinc-100">{model.userById.get(p.user_id)?.name}</span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">€{nf(model.amount(p))}</span>
                        </div>
                      ))}
                      <div className="flex items-center justify-between text-xs text-zinc-500">
                        <span>{model.barById.get(s.bar_id)?.name}</span>
                        <div className="flex items-center gap-1">
                          <Icon name="users" variant="micro" className="size-3.5" />
                          <span>{(model.attendeesBySession.get(s.id) ?? []).length}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Day detail modal */}
      <Modal open={dayOpen} onClose={() => setDayOpen(false)} className="w-full max-w-md">
        {selectedDate ? (
          <div className="flex flex-col gap-4">
            <div>
              <Heading size="lg">{format(d(selectedDate), 'EEEE, MMMM d, yyyy')}</Heading>
              <Text>
                {selectedSessions.length} {plural('session', selectedSessions.length)}
              </Text>
            </div>

            <div className="flex flex-col gap-3">
              {selectedSessions.map((s) => {
                const payments = model.paymentsBySession.get(s.id) ?? []
                const attendees = model.attendeesBySession.get(s.id) ?? []
                const payerIds = payments.map((p) => p.user_id)
                const locked = isLocked(s)
                return (
                  <div key={s.id} className="rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 bg-zinc-50 dark:bg-zinc-800">
                      <span className="text-sm text-zinc-500 dark:text-zinc-400">{model.barById.get(s.bar_id)?.name}</span>
                      <div className="flex items-center gap-3 text-sm text-zinc-500">
                        <div className="flex items-center gap-1">
                          <Icon name="users" variant="mini" className="size-4" />
                          <span>{attendees.length} joined</span>
                        </div>
                        {!locked ? (
                          <Button size="xs" icon="pencil-square" onClick={() => openEdit(s.id)} />
                        ) : (
                          <span title="Too old to edit">
                            <Button size="xs" icon="lock-closed" disabled />
                          </span>
                        )}
                        {isAdmin ? <Button size="xs" icon="trash" variant="danger" onClick={() => deleteSession(s.id)} /> : null}
                      </div>
                    </div>
                    <div className="px-4 py-2 flex flex-wrap gap-1.5">
                      {attendees.map((a) => {
                        const isMe = a.user_id === me
                        const name = model.userById.get(a.user_id)?.name
                        return payerIds.includes(a.user_id) ? (
                          <Badge key={a.id} color="red" size="sm" icon="banknotes" className={isMe ? 'ring-1 ring-offset-1 ring-red-400' : ''}>
                            {name}
                          </Badge>
                        ) : (
                          <Badge key={a.id} color="zinc" size="sm" className={isMe ? 'ring-1 ring-offset-1 ring-zinc-400' : ''}>
                            {name}
                          </Badge>
                        )
                      })}
                    </div>
                    <div className="flex flex-col divide-y divide-zinc-200 dark:divide-zinc-700 border-t border-zinc-200 dark:border-zinc-700">
                      {payments.map((p) => (
                        <div key={p.id} className="flex items-center justify-between px-4 py-2 text-sm">
                          <span className="text-zinc-600 dark:text-zinc-400">
                            <span className="font-semibold text-zinc-800 dark:text-zinc-100">{model.userById.get(p.user_id)?.name}</span> paid for {p.count}{' '}
                            {plural('person', p.count)}
                          </span>
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 ml-3">€{nf(model.amount(p))}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>

            <Button icon="plus" variant="primary" onClick={() => openCreateForDay(selectedDate)} className="w-full">
              Add Payment
            </Button>
          </div>
        ) : null}
      </Modal>

      {/* Create payment modal */}
      <Modal open={createDate !== null} onClose={() => setCreateDate(null)} className="w-full max-w-lg">
        <PaymentForm date={createDate ?? undefined} onCancel={() => setCreateDate(null)} onSaved={() => setCreateDate(null)} />
      </Modal>

      {/* Edit payment modal */}
      <Modal open={editId !== null} onClose={() => setEditId(null)} className="w-full max-w-lg">
        <PaymentForm sessionId={editId} onCancel={() => setEditId(null)} onSaved={() => setEditId(null)} />
      </Modal>
    </div>
  )
}

function DayCell({
  day,
  sessions,
  todayDate,
  highlighted,
  roleOf,
  dot,
  cardColor,
  onClick,
}: {
  day: Date | null
  sessions: Session[]
  todayDate: Date
  highlighted: boolean
  roleOf: (s: Session) => Role
  dot: Record<Role, string>
  cardColor: Record<Role, string>
  onClick: (date: string, hasSessions: boolean) => void
}) {
  const { model } = useData()
  const ref = useRef<HTMLDivElement>(null)
  const [glow, setGlow] = useState(false)

  useEffect(() => {
    if (!highlighted) return
    setGlow(true)
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const t = setTimeout(() => setGlow(false), 3000)
    return () => clearTimeout(t)
  }, [highlighted])

  if (!model) return null
  const key = day ? iso(day) : null
  const isToday = day ? key === iso(todayDate) : false
  const isFuture = day ? key! > iso(todayDate) : false
  const isPastEmpty = day ? !isToday && !isFuture && sessions.length === 0 : false

  return (
    <div
      ref={ref}
      onClick={day && !isFuture ? () => onClick(key!, sessions.length > 0) : undefined}
      className={cx(
        'relative min-h-16 md:min-h-28 border-b border-r border-zinc-200 dark:border-zinc-700 p-1 md:p-2 flex flex-col gap-1',
        day === null && 'bg-zinc-50 dark:bg-zinc-800/50',
        isToday && 'bg-blue-50 dark:bg-blue-950/30',
        isFuture && 'bg-zinc-50 dark:bg-zinc-800/30 opacity-50',
        isPastEmpty && 'bg-zinc-50 dark:bg-zinc-800/40 opacity-60',
        day && !isFuture && 'cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/60',
        glow && 'ring-2 ring-inset ring-blue-500 bg-blue-50! dark:bg-blue-900/20! transition-all duration-700',
      )}
    >
      {day ? (
        <>
          <span className={cx('text-xs font-semibold leading-none', isToday ? 'text-blue-600 dark:text-blue-400' : 'text-zinc-500')}>{day.getDate()}</span>

          {/* Mobile: dots */}
          {sessions.length > 0 ? (
            <div className="flex flex-wrap gap-1 md:hidden">
              {sessions.map((s) => (
                <span key={s.id} className={cx('size-2.5 rounded-full', dot[roleOf(s)])}></span>
              ))}
            </div>
          ) : null}

          {/* Desktop: full cards */}
          <div className="hidden md:flex flex-col gap-1">
            {sessions.map((s) => (
              <div key={s.id} className={cx('rounded-lg border px-2 py-1.5 flex flex-col gap-1 text-xs', cardColor[roleOf(s)])}>
                {(model.paymentsBySession.get(s.id) ?? []).map((p) => (
                  <div key={p.id} className="flex items-center justify-between">
                    <span className="font-semibold text-zinc-800 dark:text-zinc-100 truncate">{model.userById.get(p.user_id)?.name}</span>
                    <span className="text-emerald-600 dark:text-emerald-400 shrink-0 font-semibold">€{nf(model.amount(p))}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-1 text-zinc-500">
                  <span className="truncate">{model.barById.get(s.bar_id)?.name}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <Icon name="users" variant="micro" className="size-3" />
                    <span>{(model.attendeesBySession.get(s.id) ?? []).length}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}
