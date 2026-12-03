import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { callAdminFunction, useAuth } from '../lib/auth'
import { useData } from '../lib/data'
import { supabase } from '../lib/supabase'
import { initials } from '../lib/format'
import { Avatar, Badge, Button, Heading, Input, Loading, Modal, Segmented, Select, Table, Td, Text, Th, cx, confirmAction, useToast } from '../components/ui'

export default function Users() {
  const { model, loading, refresh } = useData()
  const { profile, isAdmin, impersonate } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  const [filter, setFilter] = useState<'active' | 'archived' | 'all'>('active')
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('0')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const users = useMemo(() => (model ? model.users.filter((u) => filter === 'all' || u.status === filter) : []), [model, filter])

  if (loading || !model) return <Loading />

  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error: err } = await p
    if (err) toast(err.message, 'danger')
    await refresh()
  }

  const createUser = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (password.length < 8) return setError('The password must be at least 8 characters.')
    setBusy(true)
    const res = await callAdminFunction({ action: 'create', name, email, password, role: Number(role) })
    setBusy(false)
    if (res.error) return setError(res.error)
    setName('')
    setEmail('')
    setPassword('')
    setRole('0')
    setCreateOpen(false)
    await refresh()
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <Heading size="xl">Users</Heading>
        {isAdmin ? (
          <Button icon="plus" variant="primary" onClick={() => setCreateOpen(true)}>
            Add User
          </Button>
        ) : null}
      </div>

      {/* Filter */}
      <Segmented
        className="self-start"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'active', label: 'Active' },
          { value: 'archived', label: 'Archived' },
          { value: 'all', label: 'All' },
        ]}
      />

      <Table>
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Role</Th>
            <Th>Status</Th>
            <Th>Joined</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id}>
              <Td>
                <div className={cx('flex items-center gap-3', user.status === 'archived' && 'opacity-50')}>
                  <Avatar name={user.name} initials={initials(user.name)} size="sm" />
                  <span className="font-medium">{user.name}</span>
                </div>
              </Td>
              <Td>{user.email}</Td>
              <Td>
                {user.role === 1 ? (
                  <Badge color="amber" size="sm">Admin</Badge>
                ) : (
                  <Badge color="zinc" size="sm">User</Badge>
                )}
              </Td>
              <Td>
                <Badge color={user.status === 'active' ? 'green' : 'zinc'} size="sm">
                  {user.status === 'active' ? 'Active' : 'Archived'}
                </Badge>
              </Td>
              <Td>{formatDistanceToNow(new Date(user.created_at), { addSuffix: true })}</Td>
              <Td>
                {isAdmin ? (
                  <div className="flex items-center gap-2">
                    {user.status === 'active' ? (
                      <Button
                        size="sm"
                        icon="archive-box"
                        onClick={() => {
                          const prompt = user.id === profile?.id
                            ? 'Archive your own profile? You can still sign in and restore it from the Archived filter.'
                            : `Archive ${user.name}?`
                          if (confirmAction(prompt)) run(supabase.from('profiles').update({ status: 'archived' }).eq('id', user.id))
                        }}
                      >
                        Archive
                      </Button>
                    ) : (
                      <Button size="sm" icon="arrow-uturn-left" onClick={() => run(supabase.from('profiles').update({ status: 'active' }).eq('id', user.id))}>
                        Restore
                      </Button>
                    )}
                    <Button
                      size="sm"
                      icon="shield-check"
                      onClick={() =>
                        confirmAction(user.role === 1 ? `Remove admin rights from ${user.name}?` : `Make ${user.name} an admin?`) &&
                        run(supabase.from('profiles').update({ role: user.role === 1 ? 0 : 1 }).eq('id', user.id))
                      }
                    >
                      {user.role === 1 ? 'Make User' : 'Make Admin'}
                    </Button>
                    <Button
                      size="sm"
                      icon="key"
                      aria-label={user.id === profile?.id ? 'Reset your password' : `Reset ${user.name}'s password`}
                      onClick={async () => {
                        const prompt = user.id === profile?.id
                          ? "Reset your password to 'password'?"
                          : `Reset ${user.name}'s password to 'password'?`
                        if (!confirmAction(prompt)) return
                        const res = await callAdminFunction({ action: 'reset_password', profile_id: user.id })
                        toast(res.error ?? 'Password reset.', res.error ? 'danger' : 'success')
                      }}
                    />
                    {user.id !== profile?.id ? (
                      <>
                        <Button
                          size="sm"
                          icon="arrow-right-start-on-rectangle"
                          aria-label={`Log in as ${user.name}`}
                          onClick={async () => {
                            if (!confirmAction(`Log in as ${user.name}?`)) return
                            const err = await impersonate(user.id)
                            if (err) return toast(err, 'danger')
                            navigate('/dashboard')
                          }}
                        />
                        <Button
                          size="sm"
                          icon="trash"
                          variant="danger"
                          aria-label={`Delete ${user.name}`}
                          onClick={() => confirmAction(`Permanently delete ${user.name}? This cannot be undone.`) && run(supabase.from('profiles').delete().eq('id', user.id))}
                        />
                      </>
                    ) : null}
                  </div>
                ) : null}
              </Td>
            </tr>
          ))}
        </tbody>
      </Table>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} className="w-full max-w-md">
        <form onSubmit={createUser} className="flex flex-col gap-6">
          <div>
            <Heading size="lg">Add User</Heading>
            <Text className="mt-1">Create a new user account.</Text>
          </div>
          <Input value={name} onChange={(e) => setName(e.target.value)} label="Name" placeholder="Full name" required />
          <Input value={email} onChange={(e) => setEmail(e.target.value)} label="Email" type="email" placeholder="email@example.com" required />
          <Input value={password} onChange={(e) => setPassword(e.target.value)} label="Password" type="password" placeholder="Min. 8 characters" required viewable />
          <Select label="Role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="0">User</option>
            <option value="1">Admin</option>
          </Select>
          {error ? <p className="text-sm text-red-500 -mt-2">{error}</p> : null}
          <div className="flex gap-2 justify-end">
            <Button type="button" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={busy}>Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
