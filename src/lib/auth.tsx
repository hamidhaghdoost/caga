import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session as AuthSession } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import type { Profile } from './types'

const IMPERSONATE_KEY = 'cagatori.impersonating'

interface AuthCtx {
  session: AuthSession | null
  profile: Profile | null
  loading: boolean
  isAdmin: boolean
  impersonating: boolean
  signIn: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  impersonate: (profileId: number) => Promise<string | null>
  stopImpersonating: () => Promise<void>
  reloadProfile: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export async function callAdminFunction<T = any>(body: Record<string, unknown>): Promise<{ data?: T; error?: string }> {
  const { data, error } = await supabase.functions.invoke('admin-users', { body })
  if (error) {
    // the function answers { error } with a 4xx status: dig the message out of the response
    try {
      const ctx = (error as any).context
      if (ctx && typeof ctx.json === 'function') {
        const j = await ctx.json()
        if (j?.error) return { error: j.error }
      }
    } catch {
      /* ignore */
    }
    return { error: error.message }
  }
  if (data?.error) return { error: data.error }
  return { data: data as T }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [session, setSession] = useState<AuthSession | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [booting, setBooting] = useState(true)
  const [profileReady, setProfileReady] = useState(false)
  const [impersonating, setImpersonating] = useState(() => {
    try {
      return Boolean(sessionStorage.getItem(IMPERSONATE_KEY))
    } catch {
      return false
    }
  })

  const loadProfile = useCallback(async (s: AuthSession | null) => {
    if (!s) {
      setProfile(null)
      setProfileReady(true)
      return
    }
    const { data } = await supabase.from('profiles').select('*').eq('auth_id', s.user.id).maybeSingle()
    setProfile((data as Profile | null) ?? null)
    setProfileReady(true)
  }, [])

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return
      setSession(data.session)
      await loadProfile(data.session)
      if (alive) setBooting(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setProfileReady(false)
      // defer: never call supabase inside the auth callback synchronously
      setTimeout(() => loadProfile(s), 0)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [loadProfile])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? 'These credentials do not match our records.' : null
  }, [])

  const signOut = useCallback(async () => {
    try {
      sessionStorage.removeItem(IMPERSONATE_KEY)
    } catch {
      /* ignore */
    }
    setImpersonating(false)
    await supabase.auth.signOut()
    qc.clear()
  }, [qc])

  const impersonate = useCallback(
    async (profileId: number) => {
      const { data: cur } = await supabase.auth.getSession()
      if (!cur.session) return 'Not signed in'
      const res = await callAdminFunction<{ token_hash: string }>({ action: 'impersonate', profile_id: profileId })
      if (res.error || !res.data) return res.error ?? 'Failed'
      try {
        sessionStorage.setItem(
          IMPERSONATE_KEY,
          JSON.stringify({ access_token: cur.session.access_token, refresh_token: cur.session.refresh_token }),
        )
      } catch {
        return 'Browser storage is unavailable.'
      }
      const { error } = await supabase.auth.verifyOtp({ token_hash: res.data.token_hash, type: 'magiclink' })
      if (error) {
        sessionStorage.removeItem(IMPERSONATE_KEY)
        return error.message
      }
      setImpersonating(true)
      qc.clear()
      return null
    },
    [qc],
  )

  const stopImpersonating = useCallback(async () => {
    let saved: { access_token: string; refresh_token: string } | null = null
    try {
      saved = JSON.parse(sessionStorage.getItem(IMPERSONATE_KEY) ?? 'null')
      sessionStorage.removeItem(IMPERSONATE_KEY)
    } catch {
      /* ignore */
    }
    setImpersonating(false)
    if (saved) await supabase.auth.setSession(saved)
    qc.clear()
  }, [qc])

  const value = useMemo<AuthCtx>(
    () => ({
      session,
      profile,
      loading: booting || (session !== null && !profileReady),
      isAdmin: profile?.role === 1,
      impersonating,
      signIn,
      signOut,
      impersonate,
      stopImpersonating,
      reloadProfile: () => loadProfile(session),
    }),
    [session, profile, booting, profileReady, impersonating, signIn, signOut, impersonate, stopImpersonating, loadProfile],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth outside AuthProvider')
  return v
}
