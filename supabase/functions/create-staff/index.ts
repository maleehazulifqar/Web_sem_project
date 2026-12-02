// Creates a rider account (name, email, password). Deploy with:
//   supabase functions deploy create-staff
// The service role key is available inside the function only; it is never sent to the browser.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

const EMAIL = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405)

  const url = Deno.env.get('SUPABASE_URL')!
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

  // 1. The caller must be signed in, and must be the owner (admin).
  const caller = createClient(url, anonKey, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
    auth: { persistSession: false },
  })
  const { data: { user } } = await caller.auth.getUser()
  if (!user) return json({ error: 'Please log in again.' }, 401)
  const { data: me } = await caller.from('profiles').select('role').eq('id', user.id).single()
  if (me?.role !== 'admin') return json({ error: 'Only the owner can create staff accounts.' }, 403)

  // 2. Validate the input on the server too.
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request.' }, 400)
  }
  const name = String(body.name ?? '').trim()
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  if (name.length < 3 || name.length > 80) return json({ error: 'Name must be 3 to 80 characters.' }, 400)
  if (email.length > 254 || email.includes('..') || !EMAIL.test(email)) return json({ error: 'Enter a valid email address.' }, 400)
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return json({ error: 'Password needs at least 8 characters, with a letter and a number.' }, 400)
  }

  // 3. Create the login. The signup trigger creates the profile row.
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  })
  if (error || !created.user) return json({ error: error?.message ?? 'Could not create the account.' }, 400)

  // 4. Give them the rider role.
  const { error: roleError } = await admin.from('profiles').update({ role: 'rider' }).eq('id', created.user.id)
  if (roleError) return json({ error: `Account created, but the rider role could not be set: ${roleError.message}` }, 500)

  return json({ id: created.user.id, email, role: 'rider' })
})
