import { useState, type FormEvent, type ReactNode } from 'react'
import { NavLink, Navigate, useNavigate, useParams } from 'react-router-dom'
import { callAdminFunction, useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { Button, Heading, Input, Modal, Segmented, Text, cx, useToast } from '../components/ui'

function SettingsLayout({ heading, subheading, children }: { heading: string; subheading: string; children: ReactNode }) {
  const link = ({ isActive }: { isActive: boolean }) =>
    cx(
      'h-10 lg:h-8 flex items-center rounded-lg px-3 text-sm font-medium my-px border',
      isActive
        ? 'text-(--color-accent-content) bg-white dark:bg-white/[7%] border-zinc-200 dark:border-transparent'
        : 'text-zinc-500 dark:text-white/80 border-transparent hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-800/5 dark:hover:bg-white/[7%]',
    )
  return (
    <section className="w-full p-6 lg:p-8">
      <div className="relative mb-6 w-full">
        <Heading size="xl" as="h1">Settings</Heading>
        <p className="mb-6 mt-2 text-base text-zinc-500 dark:text-white/70">Manage your profile and account settings</p>
        <hr className="border-zinc-800/10 dark:border-white/20" />
      </div>
      <div className="flex items-start max-md:flex-col">
        <div className="me-10 w-full pb-4 md:w-[220px]">
          <nav aria-label="Settings" className="flex flex-col">
            <NavLink to="/settings/profile" className={link}>Profile</NavLink>
            <NavLink to="/settings/security" className={link}>Security</NavLink>
            <NavLink to="/settings/appearance" className={link}>Appearance</NavLink>
          </nav>
        </div>
        <hr className="md:hidden w-full border-zinc-800/10 dark:border-white/20" />
        <div className="flex-1 self-stretch max-md:pt-6">
          <Heading>{heading}</Heading>
          <p className="text-sm text-zinc-500 dark:text-white/70">{subheading}</p>
          <div className="mt-5 w-full max-w-lg">{children}</div>
        </div>
      </div>
    </section>
  )
}

function Profile() {
  const { profile, reloadProfile, signOut } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [name, setName] = useState(profile?.name ?? '')
  const [email, setEmail] = useState(profile?.email ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [delOpen, setDelOpen] = useState(false)
  const [delPassword, setDelPassword] = useState('')
  const [delError, setDelError] = useState('')

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setError('')
    setBusy(true)
    if (name.trim() !== profile.name) {
      const { error: err } = await supabase.from('profiles').update({ name: name.trim() }).eq('id', profile.id)
      if (err) {
        setBusy(false)
        return setError(err.code === '23505' ? 'A user with this name already exists.' : err.message)
      }
    }
    if (email.trim().toLowerCase() !== profile.email) {
      const res = await callAdminFunction({ action: 'set_email', email })
      if (res.error) {
        setBusy(false)
        return setError(res.error)
      }
    }
    await reloadProfile()
    setBusy(false)
    toast('Profile updated.', 'success')
  }

  const remove = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    setDelError('')
    const { error: pwError } = await supabase.auth.signInWithPassword({ email: profile.email, password: delPassword })
    if (pwError) return setDelError('The password is incorrect.')
    const res = await callAdminFunction({ action: 'delete_self' })
    if (res.error) return setDelError(res.error)
    await signOut()
    navigate('/')
  }

  return (
    <SettingsLayout heading="Profile" subheading="Update your name and email address">
      <form onSubmit={save} className="my-6 w-full space-y-6">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required autoFocus autoComplete="name" />
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        {error ? <p className="text-sm text-red-500">{error}</p> : null}
        <div className="flex items-center gap-4">
          <Button variant="primary" type="submit" loading={busy}>Save</Button>
        </div>
      </form>

      <section className="mt-10 space-y-6">
        <div className="relative mb-5">
          <Heading>Delete account</Heading>
          <p className="text-sm text-zinc-500 dark:text-white/70">Delete your account and all of its resources</p>
        </div>
        <Button variant="danger" onClick={() => setDelOpen(true)}>Delete account</Button>

        <Modal open={delOpen} onClose={() => setDelOpen(false)} className="min-w-[22rem]">
          <form onSubmit={remove} className="space-y-6">
            <div>
              <Heading size="lg">Are you sure you want to delete your account?</Heading>
              <Text className="mt-2">
                Once your account is deleted, all of its resources and data will be permanently deleted. Please enter your password to confirm you would like to permanently delete your account.
              </Text>
            </div>
            <Input label="Password" type="password" value={delPassword} onChange={(e) => setDelPassword(e.target.value)} error={delError} viewable />
            <div className="flex justify-end space-x-2 rtl:space-x-reverse">
              <Button type="button" onClick={() => setDelOpen(false)}>Cancel</Button>
              <Button variant="danger" type="submit">Delete account</Button>
            </div>
          </form>
        </Modal>
      </section>
    </SettingsLayout>
  )
}

function Security() {
  const { profile } = useAuth()
  const toast = useToast()
  const [current, setCurrent] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ current?: string; password?: string }>({})
  const [busy, setBusy] = useState(false)

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!profile) return
    const errs: typeof errors = {}
    if (password.length < 8) errs.password = 'The password field must be at least 8 characters.'
    else if (password !== confirm) errs.password = 'The password field confirmation does not match.'
    setBusy(true)
    const { error: pwError } = await supabase.auth.signInWithPassword({ email: profile.email, password: current })
    if (pwError) errs.current = 'The password is incorrect.'
    if (Object.keys(errs).length) {
      setErrors(errs)
      setBusy(false)
      setCurrent('')
      setPassword('')
      setConfirm('')
      return
    }
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) return setErrors({ password: error.message })
    setErrors({})
    setCurrent('')
    setPassword('')
    setConfirm('')
    toast('Password updated.', 'success')
  }

  return (
    <SettingsLayout heading="Update password" subheading="Ensure your account is using a long, random password to stay secure">
      <form onSubmit={save} className="mt-6 space-y-6">
        <Input label="Current password" type="password" value={current} onChange={(e) => setCurrent(e.target.value)} required autoComplete="current-password" viewable error={errors.current} />
        <Input label="New password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="new-password" viewable error={errors.password} />
        <Input label="Confirm password" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required autoComplete="new-password" viewable />
        <div className="flex items-center gap-4">
          <Button variant="primary" type="submit" loading={busy}>Save</Button>
        </div>
      </form>
    </SettingsLayout>
  )
}

type Appearance = 'light' | 'dark' | 'system'

function applyAppearance(mode: Appearance) {
  try {
    localStorage.setItem('flux.appearance', mode)
  } catch {
    /* ignore */
  }
  const dark = mode === 'dark' || (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
}

function AppearanceSettings() {
  const [mode, setMode] = useState<Appearance>(() => {
    try {
      return (localStorage.getItem('flux.appearance') as Appearance) || 'system'
    } catch {
      return 'system'
    }
  })
  return (
    <SettingsLayout heading="Appearance" subheading="Update the appearance settings for your account">
      <Segmented
        value={mode}
        onChange={(m) => {
          setMode(m)
          applyAppearance(m)
        }}
        options={[
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
          { value: 'system', label: 'System' },
        ]}
      />
    </SettingsLayout>
  )
}

export default function Settings() {
  const { tab } = useParams()
  if (tab === 'profile') return <Profile />
  if (tab === 'security') return <Security />
  if (tab === 'appearance') return <AppearanceSettings />
  return <Navigate to="/settings/profile" replace />
}
