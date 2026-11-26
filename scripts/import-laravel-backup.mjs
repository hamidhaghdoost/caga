// Imports a JSON backup made by the old Laravel app (GET /backup?token=...) into Supabase.
//
//   1. put VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env
//   2. npm run import:laravel -- path/to/backup_2026-05-21_18-00-01.json
//
// Users keep their ids, roles, status and their existing passwords (bcrypt hashes are carried over).
// Safe to re-run: existing rows are overwritten (upsert), nothing is deleted.

import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const file = process.argv[2]
if (!file) {
  console.error('Usage: npm run import:laravel -- <backup.json>')
  process.exit(1)
}

const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (put them in .env).')
  process.exit(1)
}

const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
const { tables } = JSON.parse(readFileSync(file, 'utf8'))

const chunk = (rows, n = 500) => Array.from({ length: Math.ceil(rows.length / n) }, (_, i) => rows.slice(i * n, i * n + n))

async function upsert(table, rows) {
  for (const part of chunk(rows)) {
    const { error } = await sb.from(table).upsert(part, { onConflict: 'id' })
    if (error) throw new Error(`${table}: ${error.message}`)
  }
  console.log(`✓ ${table}: ${rows.length}`)
}

// 1. logins + profiles
const existing = new Map()
for (let page = 1; ; page++) {
  const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 1000 })
  if (error) throw error
  data.users.forEach((u) => existing.set(u.email, u.id))
  if (data.users.length < 1000) break
}

const profiles = []
for (const u of tables.users) {
  let authId = existing.get(u.email)
  if (!authId) {
    const hash = typeof u.password === 'string' ? u.password.replace(/^\$2y\$/, '$2a$') : null
    let res = await sb.auth.admin.createUser({ email: u.email, password_hash: hash ?? undefined, email_confirm: true })
    if (res.error) {
      // older Auth servers don't accept password_hash: fall back to the default password
      res = await sb.auth.admin.createUser({ email: u.email, password: 'password', email_confirm: true })
      if (res.error) throw new Error(`${u.email}: ${res.error.message}`)
      console.warn(`! ${u.email}: could not carry the password over, set to "password"`)
    }
    authId = res.data.user.id
  }
  profiles.push({
    id: u.id,
    auth_id: authId,
    name: u.name,
    email: u.email,
    role: u.role ?? 0,
    status: u.status ?? 'active',
    created_at: u.created_at ? new Date(u.created_at.replace(' ', 'T') + 'Z').toISOString() : undefined,
  })
}
await upsert('profiles', profiles)

// 2. the rest
const stamp = (r) => (r.created_at ? new Date(r.created_at.replace(' ', 'T') + 'Z').toISOString() : undefined)
await upsert('bars', tables.bars.map((b) => ({ id: b.id, name: b.name, price: b.price, created_at: stamp(b) })))
await upsert('payment_sessions', tables.payment_sessions.map((s) => ({ id: s.id, date: s.date, time: s.time, bar_id: s.bar_id, created_at: stamp(s) })))
await upsert('session_attendees', tables.session_attendees.map((a) => ({ id: a.id, payment_session_id: a.payment_session_id, user_id: a.user_id, created_at: stamp(a) })))
await upsert('session_payments', tables.session_payments.map((p) => ({ id: p.id, payment_session_id: p.payment_session_id, user_id: p.user_id, count: Number(p.count), created_at: stamp(p) })))

const { error } = await sb.rpc('sync_sequences')
if (error) throw error
console.log('✓ id counters synced — done.')
