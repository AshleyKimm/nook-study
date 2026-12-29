import { useState } from 'react'

export function SignIn({ backend, problem }) {
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function attempt(work) {
    setBusy(true)
    setError('')
    try {
      await work()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  function submit(event) {
    event.preventDefault()
    const { name, email, password } = Object.fromEntries(new FormData(event.currentTarget))
    attempt(() => (creating ? backend.signUp(email, password, name) : backend.signIn(email, password)))
  }

  return (
    <div className="scroll sign-in">
      <h2>Study with friends</h2>
      <p className="soft">
        See who’s studying right now, and keep your minutes on every device. The timer works without an account too.
      </p>
      <button className="solid" disabled={busy} onClick={() => attempt(backend.signInWithGoogle)}>
        Continue with Google
      </button>
      <form onSubmit={submit}>
        {creating && (
          <label className="field">
            Name friends will see
            <input name="name" type="text" maxLength="30" autoComplete="nickname" required />
          </label>
        )}
        <label className="field">
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          Password
          <input
            name="password"
            type="password"
            minLength={creating ? 6 : undefined}
            autoComplete={creating ? 'new-password' : 'current-password'}
            required
          />
        </label>
        <button className="solid" disabled={busy}>
          {creating ? 'Create account' : 'Sign in'}
        </button>
      </form>
      <p className="note" role="alert">{error || problem}</p>
      <button className="small" onClick={() => setCreating(!creating)}>
        {creating ? 'I already have an account' : 'Create an account with email'}
      </button>
    </div>
  )
}
