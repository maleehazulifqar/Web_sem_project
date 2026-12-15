import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2 } from 'lucide-react'
import { passwordHint, passwordProblems } from '../lib/validators'
import { recoveryService } from '../services/accountService'
import Field, { fieldClass } from '../components/common/Field'

/* The reset token is a JWT; its payload carries the account email. Read it only to pre-fill the login form. */
function emailFromToken(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).email ?? ''
  } catch {
    return ''
  }
}

/* Opened from the email link. Supabase puts a short-lived token in the URL after the # sign. */
export default function ResetPassword() {
  const token = useMemo(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    return params.get('type') === 'recovery' ? params.get('access_token') : null
  }, [])
  const email = token ? emailFromToken(token) : ''
  const [pw, setPw] = useState({ password: '', confirm: '' })
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const problems = passwordProblems(pw.password)
    if (problems.length) return setError(`Password needs ${problems.join(', ')}. ${passwordHint}`)
    if (pw.password !== pw.confirm) return setError('The two passwords do not match.')
    setBusy(true)
    setError('')
    try {
      await recoveryService.setNewPassword(token, pw.password)
      setDone(true)
      window.history.replaceState(null, '', '/reset-password')
    } catch (err) {
      setError(`${err.message} Request a new link if this keeps happening.`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl bg-white p-8 shadow-soft">
        <h1 className="mb-4 font-display text-3xl font-extrabold text-crimson">Choose a new password</h1>
        {done ? (
          <div className="space-y-4 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-lime" />
            <p className="text-espresso/80">Your password is changed. Log in with the new password.</p>
            <Link to={`/login${email ? `?email=${encodeURIComponent(email)}` : ''}`} className="inline-block rounded-full bg-crimson px-6 py-3 font-bold text-white">Go to login</Link>
          </div>
        ) : !token ? (
          <div className="space-y-4 text-center">
            <p className="text-espresso/80">This link is missing or has expired. Request a new one.</p>
            <Link to="/forgot-password" className="inline-block rounded-full bg-crimson px-6 py-3 font-bold text-white">Request new link</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <Field id="rp-pw" label="New password">
              <input id="rp-pw" type="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} className={fieldClass(false)} />
            </Field>
            <Field id="rp-pw2" label="Repeat new password">
              <input id="rp-pw2" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className={fieldClass(false)} />
            </Field>
            <p className="text-xs text-espresso/60">{passwordHint}</p>
            {error && <p className="rounded-2xl bg-strawberry/30 p-3 text-sm font-bold text-crimson">{error}</p>}
            <button disabled={busy} className="w-full rounded-full bg-crimson py-3 font-bold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save new password'}</button>
          </form>
        )}
      </div>
    </main>
  )
}
