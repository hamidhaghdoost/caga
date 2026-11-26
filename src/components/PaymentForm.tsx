import { useMemo, useState, type FormEvent } from 'react'
import { callAdminFunction } from '../lib/auth'
import { useData } from '../lib/data'
import { supabase } from '../lib/supabase'
import { nf, shiftDays, todayIso } from '../lib/format'
import { Button, Heading, Input, Label, Modal, PlainSelect, Text, cx } from './ui'
import { Icon } from './icons'

interface PayerRow {
  user_id: string
  count: number
}

export function PaymentForm({
  date: initialDate,
  sessionId = null,
  onSaved,
  onCancel,
}: {
  date?: string
  sessionId?: number | null
  onSaved: (date: string) => void
  onCancel: () => void
}) {
  const { model, refresh } = useData()

  const initial = useMemo(() => {
    if (sessionId && model) {
      const s = model.sessionById.get(sessionId)
      if (s) {
        return {
          date: s.date,
          barId: String(s.bar_id),
          attendees: (model.attendeesBySession.get(s.id) ?? []).map((a) => String(a.user_id)),
          payers: (model.paymentsBySession.get(s.id) ?? []).map((p) => ({ user_id: String(p.user_id), count: p.count })),
        }
      }
    }
    return { date: initialDate || todayIso(), barId: '', attendees: [] as string[], payers: [{ user_id: '', count: 1 }] as PayerRow[] }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const [date, setDate] = useState(initial.date)
  const [barId, setBarId] = useState(initial.barId)
  const [attendees, setAttendees] = useState<string[]>(initial.attendees)
  const [payers, setPayers] = useState<PayerRow[]>(initial.payers)
  const [showArchived, setShowArchived] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<{ bar?: string; attendees?: string; payers?: string }>({})

  const [quickOpen, setQuickOpen] = useState(false)
  const [newUserName, setNewUserName] = useState('')
  const [newUserError, setNewUserError] = useState('')
  const [newUserBusy, setNewUserBusy] = useState(false)

  const activeUsers = useMemo(() => (model?.users ?? []).filter((u) => u.status === 'active'), [model])
  const archivedUsers = useMemo(() => (model?.users ?? []).filter((u) => u.status === 'archived'), [model])
  const bars = useMemo(() => [...(model?.bars ?? [])].sort((a, b) => a.name.localeCompare(b.name)), [model])

  const selectedBar = bars.find((b) => String(b.id) === String(barId)) ?? null
  const payerTotalCount = payers.reduce((s, p) => s + (Math.trunc(Number(p.count)) || 0), 0)
  const totalAmount = selectedBar ? (payerTotalCount * selectedBar.price).toFixed(2) : '0.00'
  const formattedDate = (() => {
    try {
      return new Date(date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return ''
    }
  })()

  const redistribute = (list: PayerRow[], attendeeCount: number): PayerRow[] => {
    const n = list.length
    if (!n) return list
    const base = Math.floor(attendeeCount / n)
    const rem = attendeeCount % n
    return list.map((p, i) => ({ ...p, count: base + (i < rem ? 1 : 0) }))
  }

  const toggleAttendee = (id: number) => {
    const key = String(id)
    if (attendees.includes(key)) {
      const next = attendees.filter((a) => a !== key)
      const remaining = payers.filter((p) => p.user_id !== key)
      setAttendees(next)
      setPayers(redistribute(remaining.length ? remaining : [{ user_id: '', count: 0 }], next.length))
    } else {
      const next = [...attendees, key]
      setAttendees(next)
      setPayers(redistribute(payers, next.length))
    }
  }

  const canAddPayer = payers.length < attendees.length
  const addPayer = () => {
    if (!canAddPayer) return
    setPayers(redistribute([...payers, { user_id: '', count: 0 }], attendees.length))
  }
  const removePayer = (i: number) => {
    if (payers.length <= 1) return
    setPayers(redistribute(payers.filter((_, idx) => idx !== i), attendees.length))
  }

  const availableForPayer = (i: number) => {
    const taken = new Set(payers.filter((_, idx) => idx !== i).map((p) => p.user_id).filter((id) => id !== ''))
    const ok = (u: { id: number }) => attendees.includes(String(u.id)) && !taken.has(String(u.id))
    return { active: activeUsers.filter(ok), archived: archivedUsers.filter(ok) }
  }

  const archivedCount = archivedUsers.length
  const checkboxCard = (user: { id: number; name: string }, archived: boolean) => {
    const on = attendees.includes(String(user.id))
    return (
      <label
        key={user.id}
        onClick={(e) => {
          e.preventDefault()
          toggleAttendee(user.id)
        }}
        className={cx(
          'flex items-center gap-2 cursor-pointer rounded-lg border px-3 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800',
          on
            ? cx('bg-blue-50 dark:bg-blue-950', archived ? 'border-blue-400' : 'border-blue-500')
            : cx('border-zinc-200 dark:border-zinc-700', archived && 'opacity-60'),
        )}
      >
        <input type="checkbox" checked={on} readOnly tabIndex={-1} className="rounded border-zinc-300 pointer-events-none" />
        <span className="text-sm font-medium">{user.name}</span>
      </label>
    )
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs: typeof errors = {}
    if (!barId) errs.bar = 'Please select a bar.'
    if (attendees.length < 2) errs.attendees = 'Please select at least 2 people.'
    if (payers.some((p) => !p.user_id)) errs.payers = 'Please select a person for each payer row.'
    else if (payers.some((p) => !(Math.trunc(Number(p.count)) >= 1))) errs.payers = 'Each payer must pay for at least 1 coffee.'
    else if (payerTotalCount !== attendees.length)
      errs.payers = `The total count of coffees (${payerTotalCount}) must equal the number of joined people (${attendees.length}).`
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    const { error } = await supabase.rpc('save_payment_session', {
      p_session_id: sessionId,
      p_date: date,
      p_bar_id: Number(barId),
      p_attendees: attendees.map(Number),
      p_payers: payers.map((p) => ({ user_id: Number(p.user_id), count: Math.trunc(Number(p.count)) })),
    })
    if (error) {
      setSaving(false)
      setErrors({ payers: error.message })
      return
    }
    await refresh()
    setSaving(false)
    onSaved(date)
  }

  const createQuickUser = async (e: FormEvent) => {
    e.preventDefault()
    const name = newUserName.trim()
    if (!name) return setNewUserError('Name is required.')
    setNewUserBusy(true)
    const res = await callAdminFunction<{ profile: { id: number; name: string } }>({ action: 'create', name })
    if (res.error || !res.data) {
      setNewUserBusy(false)
      return setNewUserError(res.error ?? 'Could not create the user.')
    }
    await refresh()
    const id = String(res.data.profile.id)
    const next = [...attendees, id]
    setAttendees(next)
    setPayers(redistribute(payers, next.length))
    setNewUserBusy(false)
    setNewUserName('')
    setNewUserError('')
    setQuickOpen(false)
  }

  const slug = newUserName.toLowerCase().trim().replace(/\s+/g, '.').replace(/[^a-z0-9.]/g, '')

  return (
    <div className="flex flex-col gap-5">
      <Heading size="lg">{sessionId ? 'Edit Payment' : 'New Payment'}</Heading>

      <form onSubmit={submit} className="flex flex-col gap-5">
        {/* Date */}
        <div className="flex flex-col gap-1">
          <Label>Date</Label>
          <div className="flex items-center gap-2">
            <Button type="button" icon="chevron-left" onClick={() => setDate(shiftDays(date, -1))} />
            <div className="flex-1">
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <Button type="button" icon="chevron-right" onClick={() => setDate(shiftDays(date, 1))} />
          </div>
          <Text className="text-sm text-zinc-500">{formattedDate}</Text>
        </div>

        {/* Bar */}
        <div className="flex flex-col gap-1.5">
          <Label>Bar</Label>
          <PlainSelect value={barId} onChange={(e) => setBarId(e.target.value)}>
            <option value="">Select a bar...</option>
            {bars.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — €{nf(b.price)}
              </option>
            ))}
          </PlainSelect>
          {errors.bar ? <Text className="text-red-500 text-sm">{errors.bar}</Text> : null}
        </div>

        {/* Attendees */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>Who is joining?</Label>
            <Button type="button" size="sm" icon="user-plus" onClick={() => setQuickOpen(true)}>
              New User
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{activeUsers.map((u) => checkboxCard(u, false))}</div>

          {archivedCount > 0 ? (
            <div className="mt-1">
              <button
                type="button"
                onClick={() => setShowArchived((s) => !s)}
                className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer select-none py-1 hover:text-zinc-500 dark:hover:text-zinc-300"
              >
                <span className={cx('inline-flex transition-transform', showArchived && 'rotate-90')}>
                  <Icon name="chevron-right" variant="micro" className="size-3" />
                </span>
                <span>{archivedCount} archived</span>
              </button>
              {showArchived ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
                  {archivedUsers.map((u) => checkboxCard(u, true))}
                </div>
              ) : null}
            </div>
          ) : null}
          {errors.attendees ? <Text className="text-red-500 text-sm">{errors.attendees}</Text> : null}
        </div>

        {/* Payers */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label>Who paid?</Label>
            {canAddPayer ? (
              <Button type="button" size="sm" icon="plus" onClick={addPayer}>
                Add Payer
              </Button>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            {payers.map((payer, i) => {
              const avail = availableForPayer(i)
              return (
                <div key={i} className="flex items-end gap-2">
                  <div className="flex-1">
                    <PlainSelect
                      value={payer.user_id}
                      onChange={(e) => setPayers(payers.map((p, idx) => (idx === i ? { ...p, user_id: e.target.value } : p)))}
                    >
                      <option value="">Select person...</option>
                      {avail.active.map((u) => (
                        <option key={u.id} value={String(u.id)}>
                          {u.name}
                        </option>
                      ))}
                      {avail.archived.length > 0 ? (
                        <optgroup label="── Archived ──">
                          {avail.archived.map((u) => (
                            <option key={u.id} value={String(u.id)}>
                              {u.name}
                            </option>
                          ))}
                        </optgroup>
                      ) : null}
                    </PlainSelect>
                  </div>
                  <div className="w-24">
                    <input
                      type="number"
                      min={1}
                      value={Number.isNaN(payer.count) ? '' : payer.count}
                      onChange={(e) =>
                        setPayers(payers.map((p, idx) => (idx === i ? { ...p, count: e.target.value === '' ? NaN : Number(e.target.value) } : p)))
                      }
                      data-flux-control
                      className="w-full border rounded-lg block appearance-none text-base sm:text-sm py-2 h-10 ps-3 pe-3 bg-white dark:bg-white/10 text-zinc-700 dark:text-zinc-300 shadow-xs border-zinc-200 border-b-zinc-300/80 dark:border-white/10"
                    />
                  </div>
                  {payers.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removePayer(i)}
                      className="shrink-0 inline-flex items-center justify-center h-10 w-10 rounded-lg bg-red-500 hover:bg-red-600 dark:bg-red-600 dark:hover:bg-red-500 text-white transition-colors"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="size-4">
                        <path
                          fillRule="evenodd"
                          d="M8.75 1A2.75 2.75 0 0 0 6 3.75v.443c-.795.077-1.584.176-2.365.298a.75.75 0 1 0 .23 1.482l.149-.022.841 10.518A2.75 2.75 0 0 0 7.596 19h4.807a2.75 2.75 0 0 0 2.742-2.53l.841-10.52.149.023a.75.75 0 0 0 .23-1.482A41.03 41.03 0 0 0 14 4.193V3.75A2.75 2.75 0 0 0 11.25 1h-2.5ZM10 4c.84 0 1.673.025 2.5.075V3.75c0-.69-.56-1.25-1.25-1.25h-2.5c-.69 0-1.25.56-1.25 1.25v.325C9.327 4.025 9.66 4 10 4ZM8.58 7.72a.75.75 0 0 0-1.5.06l.3 7.5a.75.75 0 1 0 1.5-.06l-.3-7.5Zm4.34.06a.75.75 0 1 0-1.5-.06l-.3 7.5a.75.75 0 1 0 1.5.06l.3-7.5Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
        {errors.payers ? <Text className="text-red-500 text-sm">{errors.payers}</Text> : null}

        {/* Summary */}
        {selectedBar && payerTotalCount > 0 ? (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-3 flex items-center justify-between">
            <Text>{`${payerTotalCount} × €${selectedBar.price.toFixed(2)}`}</Text>
            <Heading size="lg">{`€${totalAmount}`}</Heading>
          </div>
        ) : null}

        <div className="flex gap-2 justify-end">
          <Button type="button" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={saving}>
            Save
          </Button>
        </div>
      </form>

      {/* Quick add user modal */}
      <Modal open={quickOpen} onClose={() => { setQuickOpen(false); setNewUserName(''); setNewUserError('') }} className="w-full max-w-sm">
        <form onSubmit={createQuickUser} className="flex flex-col gap-5">
          <div>
            <Heading size="lg">Add User</Heading>
            <Text className="mt-1">They will be added and checked in automatically.</Text>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Name</Label>
            <Input value={newUserName} onChange={(e) => setNewUserName(e.target.value)} placeholder="Full name" autoFocus />
            {newUserError ? <div className="text-red-500 text-sm">{newUserError}</div> : null}
            {newUserName.trim().length > 0 ? (
              <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-3 py-2.5 text-xs text-zinc-500 dark:text-zinc-400 flex flex-col gap-1">
                <span className="font-medium text-zinc-700 dark:text-zinc-300">Credentials for the new user to login:</span>
                <span>
                  Email: <strong className="font-mono text-zinc-800 dark:text-zinc-100">{slug + '@fbk.eu'}</strong>
                </span>
                <span>
                  Password: <strong className="font-mono text-zinc-800 dark:text-zinc-100">password</strong>
                </span>
              </div>
            ) : null}
          </div>
          <div className="flex gap-2 justify-end">
            <Button type="button" onClick={() => { setQuickOpen(false); setNewUserName(''); setNewUserError('') }}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={newUserBusy}>
              Add
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

