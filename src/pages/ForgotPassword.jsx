import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { emailError } from '../lib/validators'
import { recoveryService } from '../services/accountService'
import Field, { fieldClass } from '../components/common/Field'

export default function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const err = emailError(email)
    setError(err)
    if (err) return
    setBusy(true)
    await recoveryService.requestReset(email.trim())
    setBusy(false)
    setSent(true)
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl bg-white p-8 shadow-soft">
        <h1 className="mb-2 font-display text-3xl font-extrabold text-crimson">Forgot password</h1>
        {sent ? (
          <div className="space-y-4 text-center">
            <MailCheck className="mx-auto h-12 w-12 text-lime" />
            <p className="text-espresso/80">If an account exists for <b>{email.trim()}</b>, a reset link is on its way. Check your inbox and spam folder.</p>
            <Link to="/login" className="inline-block rounded-full bg-crimson px-6 py-3 font-bold text-white">Back to login</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="space-y-4">
            <p className="text-espresso/70">Enter your account email. We will send you a link to choose a new password.</p>
            <Field id="fp-email" error={error}>
              <input id="fp-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" autoComplete="email" className={fieldClass(!!error)} />
            </Field>
            <button disabled={busy} className="w-full rounded-full bg-crimson py-3 font-bold text-white disabled:opacity-60">{busy ? 'Sending…' : 'Send reset link'}</button>
            <p className="text-center text-sm"><Link to="/login" className="font-bold text-crimson hover:underline">Back to login</Link></p>
          </form>
        )}
      </div>
    </main>
  )
}
