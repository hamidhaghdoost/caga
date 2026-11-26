import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { isConfigured } from '../lib/supabase'
import { AppLogoIcon } from '../components/AppLogoIcon'
import { Button, Checkbox, Heading, Input } from '../components/ui'

export default function Login() {
  const { session, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/dashboard" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const err = await signIn(email.trim(), password)
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <div className="min-h-screen bg-white antialiased dark:bg-linear-to-b dark:from-neutral-950 dark:to-neutral-900">
      <div className="bg-background flex min-h-svh flex-col items-center justify-center gap-6 p-6 md:p-10">
        <div className="flex w-full max-w-sm flex-col gap-2">
          <Link to="/" className="flex flex-col items-center gap-2 font-medium">
            <span className="flex h-9 w-9 mb-1 items-center justify-center rounded-md">
              <AppLogoIcon className="size-9 fill-current text-black dark:text-white" />
            </span>
            <span className="sr-only">Cagatori</span>
          </Link>
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-6">
              <div className="flex w-full flex-col text-center">
                <Heading size="xl">Log in to your account</Heading>
                <p className="mt-2 text-base text-zinc-500 dark:text-white/70">Enter your email and password below to log in</p>
              </div>

              {!isConfigured ? (
                <p className="text-sm text-center text-red-500">Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.</p>
              ) : null}

              <form onSubmit={submit} className="flex flex-col gap-6">
                <Input
                  label="Email address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                  autoComplete="email"
                  placeholder="email@example.com"
                  error={error}
                />
                <Input
                  label="Password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="Password"
                  viewable
                />
                <Checkbox checked={remember} onChange={setRemember} label="Remember me" />
                <div className="flex items-center justify-end">
                  <Button variant="primary" type="submit" className="w-full" loading={busy}>
                    Log in
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
