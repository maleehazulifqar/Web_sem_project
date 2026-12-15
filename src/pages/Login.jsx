import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Cloud } from 'lucide-react'
import { validateAuth } from '../lib/validators'
import { useAuth } from '../hooks/useAuth'
import Field, { fieldClass } from '../components/common/Field'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [mode, setMode] = useState(params.get('mode') === 'signup' ? 'signup' : 'login')
  const [form, setForm] = useState(() => ({ name: '', email: params.get('email') ?? '', password: '' }))
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setErrors((prev) => ({ ...prev, [name]: undefined }))
    setFormError('')
  }

  const switchMode = (next) => {
    setMode(next)
    setErrors({})
    setFormError('')
    setNotice('')
  }

  const submit = async (e) => {
    e.preventDefault()
    const found = validateAuth(mode, form)
    setErrors(found)
    if (Object.keys(found).length) return

    setSubmitting(true)
    setFormError('')
    try {
      if (mode === 'login') {
        const user = await signIn(form.email.trim(), form.password)
        navigate(location.state?.from ?? (user.role === 'admin' ? '/admin' : '/'), { replace: true })
      } else {
        const { user, needsConfirmation } = await signUp(form.name.trim(), form.email.trim(), form.password)
        if (needsConfirmation) {
          setNotice('Account created. Check your email to confirm it, then log in.')
          switchMode('login')
        } else {
          navigate('/', { replace: true })
        }
      }
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-3xl bg-white p-8 shadow-soft">
        <div className="mb-6 text-center">
          <Cloud className="mx-auto h-10 w-10 fill-strawberry text-crimson" />
          <h1 className="font-display text-3xl font-extrabold text-crimson">{mode === 'login' ? 'Welcome back' : 'Join Sugar Cloud'}</h1>
        </div>

        <div className="mb-5 flex rounded-full bg-cream p-1" role="tablist">
          {[['login', 'Login'], ['signup', 'Sign up']].map(([m, label]) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={`flex-1 rounded-full py-2 text-sm font-bold transition ${mode === m ? 'bg-crimson text-white' : 'text-espresso'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {notice && <p className="mb-4 rounded-2xl bg-lime/40 p-3 text-sm font-bold text-limeink">{notice}</p>}

        <form onSubmit={submit} noValidate className="space-y-4">
          {mode === 'signup' && (
            <Field id="auth-name" error={errors.name}>
              <input id="auth-name" name="name" value={form.name} onChange={update} placeholder="Full name" autoComplete="name" className={fieldClass(errors.name)} />
            </Field>
          )}
          <Field id="auth-email" error={errors.email}>
            <input id="auth-email" name="email" type="email" value={form.email} onChange={update} placeholder="Email" autoComplete="email" className={fieldClass(errors.email)} />
          </Field>
          <Field id="auth-password" error={errors.password}>
            <input
              id="auth-password"
              name="password"
              type="password"
              value={form.password}
              onChange={update}
              placeholder="Password (min 8 characters)"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className={fieldClass(errors.password)}
            />
          </Field>

          {formError && <p className="rounded-2xl bg-strawberry/30 p-3 text-sm font-bold text-crimson">{formError}</p>}

          <button type="submit" disabled={submitting} className="w-full rounded-full bg-crimson py-3 font-bold text-white shadow-soft transition hover:scale-[1.02] disabled:opacity-60">
            {submitting ? 'Please wait…' : mode === 'login' ? 'Login' : 'Create account'}
          </button>
          {mode === 'login' && (
            <p className="text-center text-sm"><Link to="/forgot-password" className="font-bold text-crimson hover:underline">Forgot password?</Link></p>
          )}
        </form>
      </div>
    </main>
  )
}
