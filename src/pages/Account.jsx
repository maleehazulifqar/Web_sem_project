import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { KeyRound, Mail, ShieldAlert, UserCircle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import Field, { fieldClass } from '../components/common/Field'
import { accountService } from '../services/accountService'
import { emailError, passwordHint, passwordProblems } from '../lib/validators'

/** Every signed-in user manages their own name, email and password. The owner also transfers ownership here. */
export default function Account() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [pw, setPw] = useState({ password: '', confirm: '' })
  const [owner, setOwner] = useState({ email: '', typed: '' })
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState({ type: '', text: '' })

  const run = async (key, fn, okText) => {
    setBusy(key)
    setMsg({ type: '', text: '' })
    try {
      await fn()
      setMsg({ type: 'ok', text: okText })
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    } finally {
      setBusy('')
    }
  }

  const saveName = () =>
    run('name', () => {
      if (name.trim().length < 3) throw new Error('Name must be at least 3 characters.')
      return accountService.updateName(name.trim())
    }, 'Name updated. It shows the new name after you reload the page.')

  const saveEmail = () =>
    run('email', () => {
      const err = emailError(email)
      if (err) throw new Error(err)
      return accountService.changeEmail(email.trim())
    }, 'We sent a confirmation link to your new email. Click it to finish the change.')

  const savePassword = () =>
    run('password', () => {
      const problems = passwordProblems(pw.password)
      if (problems.length) throw new Error(`Password needs ${problems.join(', ')}. ${passwordHint}`)
      if (pw.password !== pw.confirm) throw new Error('The two passwords do not match.')
      return accountService.changePassword(pw.password).then(() => setPw({ password: '', confirm: '' }))
    }, 'Password changed. Use the new password next time you log in.')

  const transfer = () =>
    run('owner', async () => {
      const err = emailError(owner.email)
      if (err) throw new Error(err)
      if (owner.typed !== 'TRANSFER') throw new Error('Type TRANSFER in capitals to confirm.')
      await accountService.transferOwnership(owner.email.trim())
      await signOut()
      navigate('/login', { replace: true })
    }, 'Ownership transferred.')

  const Card = ({ icon: Icon, title, children }) => (
    <section className="rounded-3xl bg-white p-6 shadow-soft">
      <h2 className="mb-4 flex items-center gap-2 font-display text-xl font-bold text-crimson"><Icon className="h-5 w-5" /> {title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  )

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
      <div>
        <h1 className="font-display text-4xl font-extrabold text-crimson">My account</h1>
        <p className="text-sm text-espresso/70">Signed in as {user?.email} · {user?.role === 'admin' ? 'Owner' : user?.role === 'rider' ? 'Rider' : 'Customer'}</p>
      </div>

      {msg.text && (
        <p role="status" className={`rounded-2xl p-4 text-sm font-bold ${msg.type === 'ok' ? 'bg-lime/40 text-limeink' : 'bg-strawberry/40 text-crimson'}`}>{msg.text}</p>
      )}

      <Card icon={UserCircle} title="Your name">
        <Field id="a-name" label="Display name">
          <input id="a-name" value={name} onChange={(e) => setName(e.target.value)} className={fieldClass(false)} />
        </Field>
        <button onClick={saveName} disabled={busy === 'name'} className="rounded-full bg-crimson px-6 py-2.5 font-bold text-white disabled:opacity-60">Save name</button>
      </Card>

      <Card icon={Mail} title="Login email">
        <Field id="a-email" label="Email">
          <input id="a-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={fieldClass(false)} />
        </Field>
        <p className="text-xs text-espresso/60">We send a confirmation link to the new address. Your email only changes after you click it.</p>
        <button onClick={saveEmail} disabled={busy === 'email'} className="rounded-full bg-crimson px-6 py-2.5 font-bold text-white disabled:opacity-60">Change email</button>
      </Card>

      <Card icon={KeyRound} title="Password">
        <Field id="a-pw" label="New password">
          <input id="a-pw" type="password" autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} className={fieldClass(false)} />
        </Field>
        <Field id="a-pw2" label="Repeat new password">
          <input id="a-pw2" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} className={fieldClass(false)} />
        </Field>
        <p className="text-xs text-espresso/60">{passwordHint}</p>
        <button onClick={savePassword} disabled={busy === 'password'} className="rounded-full bg-crimson px-6 py-2.5 font-bold text-white disabled:opacity-60">Change password</button>
      </Card>

      {user?.role === 'admin' && (
        <Card icon={ShieldAlert} title="Transfer ownership">
          <p className="text-sm text-espresso/70">
            Gives the owner (admin) role to another account that already has a Sugar Cloud login. You will become a customer and lose access to the dashboard.
          </p>
          <Field id="o-email" label="New owner's email">
            <input id="o-email" type="email" value={owner.email} onChange={(e) => setOwner({ ...owner, email: e.target.value })} className={fieldClass(false)} />
          </Field>
          <Field id="o-typed" label="Type TRANSFER to confirm">
            <input id="o-typed" value={owner.typed} onChange={(e) => setOwner({ ...owner, typed: e.target.value })} className={fieldClass(false)} />
          </Field>
          <button onClick={transfer} disabled={busy === 'owner'} className="rounded-full bg-espresso px-6 py-2.5 font-bold text-white disabled:opacity-60">Transfer ownership</button>
        </Card>
      )}
    </main>
  )
}
