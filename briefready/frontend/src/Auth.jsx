import { useEffect, useState } from 'react'
import App from './App.jsx'
import { getCurrentUser, loginAccount, logoutAccount, registerAccount } from './services/api.js'

const input =
  'w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-violet-500 focus:bg-white focus:ring-4 focus:ring-violet-100'
const btn =
  'group flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 py-4 font-semibold text-white shadow-lg shadow-slate-900/15 transition hover:-translate-y-0.5 hover:bg-violet-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600'

export default function Auth() {
  const [screen, setScreen] = useState('signup')
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [user, setUser] = useState(null)
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [checkingSession, setCheckingSession] = useState(true)

  useEffect(() => {
    let active = true
    getCurrentUser()
      .then(currentUser => {
        if (active) {
          setUser(currentUser)
          setScreen('app')
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingSession(false)
      })
    return () => { active = false }
  }, [])

  const field = key => ({
    id: key,
    className: input,
    required: true,
    value: form[key],
    onChange: e => setForm(current => ({ ...current, [key]: e.target.value })),
  })

  const open = next => {
    setScreen(next)
    setError('')
    setNotice('')
    setForm(current => ({ ...current, password: '', confirm: '' }))
  }

  const submit = async e => {
    e.preventDefault()
    if (form.password.length < 8) return setError('Password must be at least 8 characters.')
    if (screen === 'signup' && form.password !== form.confirm) {
      return setError('Passwords do not match.')
    }
    setLoading(true)
    setError('')
    try {
      if (screen === 'signup') {
        await registerAccount({
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        })
        setForm(current => ({ ...current, password: '', confirm: '' }))
        setScreen('login')
        setNotice('Account created. Sign in with your email and password.')
        return
      }

      const currentUser = await loginAccount({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      })
      setUser(currentUser)
      setScreen('app')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  if (screen === 'app') {
    return (
      <App
        user={user}
        onLogout={async () => {
          try {
            await logoutAccount()
            setUser(null)
            open('login')
          } catch (requestError) {
            setUser(null)
            open('login')
            setError(requestError.message)
          }
        }}
      />
    )
  }

  if (checkingSession) {
    return <main className="grid min-h-screen place-items-center bg-slate-950 text-sm font-medium text-white">Connecting to BriefReady…</main>
  }

  return (
    <main className="relative isolate min-h-screen overflow-hidden bg-slate-950 text-white">
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-950 via-indigo-950 to-fuchsia-950" />
      <div className="absolute -left-32 top-20 -z-10 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl" />
      <div className="absolute -bottom-40 right-0 -z-10 h-[30rem] w-[30rem] rounded-full bg-fuchsia-500/20 blur-3xl" />

      <div className="mx-auto grid min-h-screen max-w-7xl items-center gap-12 px-6 py-10 sm:px-10 lg:grid-cols-2 lg:gap-20 lg:px-16">
        <section className="mx-auto w-full max-w-xl">
          <a href="/" className="inline-flex items-center gap-3" aria-label="BriefReady home">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-300 text-lg font-black text-slate-950 shadow-lg shadow-lime-300/20">
              B
            </span>
            <span className="text-xl font-bold tracking-tight">BriefReady</span>
          </a>

          <div className="mt-10 sm:mt-14">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-lime-200 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-lime-300" />
              Big ideas, made real
            </span>
            <h1 className="mt-6 max-w-lg text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
              Your next big thing
              <span className="block bg-gradient-to-r from-lime-200 via-cyan-200 to-violet-300 bg-clip-text text-transparent">
                starts right here.
              </span>
            </h1>
            <p className="mt-5 max-w-md text-base leading-7 text-indigo-100/75 sm:text-lg">
              Turn the idea in your head into a brief your future team can build.
            </p>
          </div>

          <div className="mt-9 hidden items-center gap-3 text-sm text-white/65 sm:flex">
            <span className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-white/5 text-lime-200">
              01
            </span>
            <span>Drop the idea</span>
            <span className="h-px w-8 bg-white/20" />
            <span className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-white/5 text-lime-200">
              02
            </span>
            <span>Make it happen</span>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md text-slate-950">
          <div className="rounded-[2rem] border border-white/60 bg-white p-6 shadow-2xl shadow-black/30 sm:p-9">
            <div className="mb-7">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-600">
                {screen === 'login' ? 'Welcome back' : 'Your fresh start'}
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
                {screen === 'login' ? "Let's get you in." : 'Make it official.'}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                {screen === 'login'
                  ? 'Sign in and get back to building your next big idea.'
                  : 'Create your account and give that idea a place to grow.'}
              </p>
            </div>

            <form className="space-y-4" onSubmit={submit}>
              {screen === 'signup' && (
                <label htmlFor="name" className="block text-sm font-semibold text-slate-700">
                  Full name
                  <input
                    {...field('name')}
                    autoComplete="name"
                    placeholder="What should we call you?"
                    className={`${input} mt-2`}
                  />
                </label>
              )}
              <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
                Email address
                <input
                  {...field('email')}
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={`${input} mt-2`}
                />
              </label>
              <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                Password
                <span className="relative mt-2 block">
                  <input
                    {...field('password')}
                    type={show ? 'text' : 'password'}
                    autoComplete={screen === 'signup' ? 'new-password' : 'current-password'}
                    placeholder="At least 8 characters"
                    className={`${input} pr-16`}
                  />
                  <button
                    type="button"
                    onClick={() => setShow(current => !current)}
                    className="absolute inset-y-0 right-4 text-xs font-bold text-violet-700 hover:text-violet-900"
                    aria-label={show ? 'Hide password' : 'Show password'}
                  >
                    {show ? 'Hide' : 'Show'}
                  </button>
                </span>
              </label>
              {screen === 'signup' && (
                <label htmlFor="confirm" className="block text-sm font-semibold text-slate-700">
                  Confirm password
                  <input
                    {...field('confirm')}
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Type it one more time"
                    className={`${input} mt-2`}
                  />
                </label>
              )}

              {notice && (
                <p role="status" className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                  {notice}
                </p>
              )}
              {error && (
                <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {error}
                </p>
              )}
              <button disabled={loading} className={`${btn} mt-2 disabled:cursor-wait disabled:opacity-70`}>
                {loading ? 'Connecting…' : screen === 'login' ? 'Sign in' : 'Create my account'}
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">-&gt;</span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => open(screen === 'login' ? 'signup' : 'login')}
              className="mt-4 w-full text-center text-xs font-semibold text-violet-700 hover:text-violet-900"
            >
              {screen === 'login' ? 'New to BriefReady? Create an account' : 'Already have an account? Sign in'}
            </button>

            <p className="mt-6 text-center text-xs leading-5 text-slate-400">
              {screen === 'login'
                ? 'Your next big idea is right where you left it.'
                : 'No pressure. Just one small step toward making it real.'}
            </p>
          </div>
          <p className="mt-5 text-center text-xs text-white/50">
            Built for ideas that can’t wait to happen.
          </p>
        </section>
      </div>
    </main>
  )
}