import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { buildModel, type Model } from './model'
import type { Attendee, Bar, Payment, Profile, Session } from './types'

const PAGE = 1000

/** PostgREST returns at most 1000 rows per request: read a table in pages. */
async function fetchAll<T>(table: string, order = 'id'): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .order(order, { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw error
    rows.push(...((data ?? []) as T[]))
    if (!data || data.length < PAGE) break
  }
  return rows
}

async function loadAll() {
  const [users, bars, sessions, attendees, payments] = await Promise.all([
    fetchAll<Profile>('profiles'),
    fetchAll<Bar>('bars'),
    fetchAll<Session>('payment_sessions'),
    fetchAll<Attendee>('session_attendees'),
    fetchAll<Payment>('session_payments'),
  ])
  return {
    users,
    bars: bars.map((b) => ({ ...b, price: Number(b.price) })),
    sessions: sessions.map((s) => ({ ...s, date: String(s.date).slice(0, 10) })),
    attendees,
    payments: payments.map((p) => ({ ...p, count: Number(p.count) })),
  }
}

interface DataCtx {
  model: Model | undefined
  loading: boolean
  error: unknown
  refresh: () => Promise<void>
}

const Ctx = createContext<DataCtx>({ model: undefined, loading: true, error: null, refresh: async () => {} })

export function DataProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const q = useQuery({ queryKey: ['all-data'], queryFn: loadAll })
  const model = useMemo(() => (q.data ? buildModel(q.data) : undefined), [q.data])
  const value = useMemo<DataCtx>(
    () => ({
      model,
      loading: q.isLoading,
      error: q.error,
      refresh: async () => {
        await qc.invalidateQueries({ queryKey: ['all-data'] })
      },
    }),
    [model, q.isLoading, q.error, qc],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useData = () => useContext(Ctx)
