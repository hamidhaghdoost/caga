// Supabase Edge Function — user management that needs the service-role key.
//
// Actions (POST JSON { action, ... }):
//   create          { name, email?, password?, role? }  any signed-in user may create a bare user (name only);
//                                                        email / password / role need an admin
//   reset_password  { profile_id }                      admin — password back to "password"
//   impersonate     { profile_id }                      admin — returns a one-time token to sign in as that user
//   set_email       { email }                           change your own login email
//   delete_self     {}                                  delete your own account
//
// Deploy:  supabase functions deploy admin-users

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const fail = (message: string, status = 400) => json({ error: message }, status)

const slug = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return fail('Method not allowed', 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const anon = Deno.env.get('SUPABASE_ANON_KEY')!
  const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  const authHeader = req.headers.get('Authorization') ?? ''
  const caller = createClient(url, anon, { global: { headers: { Authorization: authHeader } } })
  const admin = createClient(url, service, { auth: { persistSession: false } })

  const { data: userData } = await caller.auth.getUser()
  if (!userData?.user) return fail('Not signed in', 401)

  const { data: me } = await admin.from('profiles').select('*').eq('auth_id', userData.user.id).single()
  if (!me) return fail('No profile for this account', 403)
  const isAdmin = me.role === 1

  let body: any
  try {
    body = await req.json()
  } catch {
    return fail('Invalid JSON')
  }

  switch (body.action) {
    case 'create': {
      const name = String(body.name ?? '').trim()
      if (!name) return fail('Name is required.')
      if (name.length > 255) return fail('Name is too long.')

      const { data: clash } = await admin.from('profiles').select('id').ilike('name', name.replace(/[%_]/g, (c) => '\\' + c)).limit(1)
      if (clash && clash.length) return fail('A user with this name already exists.')

      let email: string
      let password: string
      let role = 0

      if (isAdmin && body.email) {
        email = String(body.email).trim().toLowerCase()
        password = String(body.password ?? '')
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Please enter a valid email.')
        if (password.length < 8) return fail('The password must be at least 8 characters.')
        role = body.role === 1 || body.role === '1' ? 1 : 0
        const { data: taken } = await admin.from('profiles').select('id').eq('email', email).limit(1)
        if (taken && taken.length) return fail('This email is already taken.')
      } else {
        const base = slug(name) || 'user'
        email = `${base}@fbk.eu`
        for (let i = 2; ; i++) {
          const { data: taken } = await admin.from('profiles').select('id').eq('email', email).limit(1)
          if (!taken || !taken.length) break
          email = `${base}${i}@fbk.eu`
        }
        password = 'password'
      }

      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true })
      if (created.error || !created.data.user) return fail(created.error?.message ?? 'Could not create the login.')

      const { data: profile, error } = await admin
        .from('profiles')
        .insert({ auth_id: created.data.user.id, name, email, role })
        .select()
        .single()
      if (error) {
        await admin.auth.admin.deleteUser(created.data.user.id)
        return fail(error.message)
      }
      return json({ profile })
    }

    case 'reset_password': {
      if (!isAdmin) return fail('Admins only', 403)
      const { data: target } = await admin.from('profiles').select('auth_id').eq('id', body.profile_id).single()
      if (!target?.auth_id) return fail('This user has no login.')
      const res = await admin.auth.admin.updateUserById(target.auth_id, { password: 'password' })
      if (res.error) return fail(res.error.message)
      return json({ ok: true })
    }

    case 'impersonate': {
      if (!isAdmin) return fail('Admins only', 403)
      if (body.profile_id === me.id) return fail('That is you.', 403)
      const { data: target } = await admin.from('profiles').select('email, auth_id').eq('id', body.profile_id).single()
      if (!target?.auth_id) return fail('This user has no login.')
      const link = await admin.auth.admin.generateLink({ type: 'magiclink', email: target.email })
      if (link.error) return fail(link.error.message)
      return json({ token_hash: link.data.properties.hashed_token })
    }

    case 'set_email': {
      const email = String(body.email ?? '').trim().toLowerCase()
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail('Please enter a valid email.')
      const { data: taken } = await admin.from('profiles').select('id').eq('email', email).neq('id', me.id).limit(1)
      if (taken && taken.length) return fail('This email is already taken.')
      const res = await admin.auth.admin.updateUserById(userData.user.id, { email, email_confirm: true })
      if (res.error) return fail(res.error.message)
      const { error } = await admin.from('profiles').update({ email }).eq('id', me.id)
      if (error) return fail(error.message)
      return json({ ok: true })
    }

    case 'delete_self': {
      const { error } = await admin.from('profiles').delete().eq('id', me.id)
      if (error) return fail(error.message)
      return json({ ok: true })
    }

    default:
      return fail('Unknown action')
  }
})
