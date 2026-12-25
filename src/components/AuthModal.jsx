import { useState } from 'react'
import { X, Mail, Lock, User, Sparkles, AlertCircle, CheckCircle2, Loader2, ArrowRight } from 'lucide-react'
import { loginWithGoogle, loginWithEmail, registerWithEmail, resetPasswordEmail } from '../firebase'
import useStore from '../store'

export default function AuthModal({ isOpen, onClose }) {
  const [tab, setTab] = useState('login') // 'login' | 'register' | 'forgot'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const setUser = useStore((s) => s.setUser)

  if (!isOpen) return null

  const handleGoogleSignIn = async () => {
    setError('')
    setSuccessMsg('')
    setGoogleLoading(true)
    const result = await loginWithGoogle()
    setGoogleLoading(false)
    if (result.success) {
      setUser(result.user)
      onClose()
    } else {
      setError(result.error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')

    if (!email) {
      setError('Please enter your email address.')
      return
    }

    if (tab === 'forgot') {
      setLoading(true)
      const res = await resetPasswordEmail(email)
      setLoading(false)
      if (res.success) {
        setSuccessMsg('Password reset link has been sent to your email!')
      } else {
        setError(res.error)
      }
      return
    }

    if (!password) {
      setError('Please enter your password.')
      return
    }

    setLoading(true)
    if (tab === 'register') {
      const res = await registerWithEmail(email, password, displayName)
      setLoading(false)
      if (res.success) {
        setUser(res.user)
        onClose()
      } else {
        setError(res.error)
      }
    } else {
      const res = await loginWithEmail(email, password)
      setLoading(false)
      if (res.success) {
        setUser(res.user)
        onClose()
      } else {
        setError(res.error)
      }
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs anim-fade">
      <div
        className="relative w-full max-w-[420px] rounded-2xl border border-[#262732] bg-[#14151B] p-6 shadow-2xl anim-scale text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 flex size-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-[#202129] hover:text-zinc-200 transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>

        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="inline-flex size-11 items-center justify-center rounded-xl border border-[#2E303B] bg-[#1C1D24] text-white shadow-sm mb-3">
            <Sparkles size={20} className="text-emerald-400" />
          </div>
          <h2 className="text-xl font-bold text-zinc-100 tracking-tight">
            {tab === 'login' && 'Welcome to TaskFlow Pro'}
            {tab === 'register' && 'Create your Account'}
            {tab === 'forgot' && 'Reset Password'}
          </h2>
          <p className="mt-1 text-[12px] text-zinc-400">
            {tab === 'forgot'
              ? 'Enter your email to receive a password reset link.'
              : 'Sign in to sync your tasks & habits across all devices in real-time.'}
          </p>
        </div>

        {/* Google 1-Click Sign-In */}
        {tab !== 'forgot' && (
          <>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading || loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-[#2F313D] bg-[#1C1D24] py-2.5 px-4 text-[13px] font-medium text-zinc-100 hover:bg-[#23252E] hover:border-zinc-500 active:scale-[0.98] transition-all cursor-pointer shadow-xs disabled:opacity-50"
            >
              {googleLoading ? (
                <Loader2 size={16} className="animate-spin text-zinc-400" />
              ) : (
                <svg className="size-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>

            {/* Divider */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#24252F]" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                or with email
              </span>
              <div className="h-px flex-1 bg-[#24252F]" />
            </div>
          </>
        )}

        {/* Tab switchers */}
        {tab !== 'forgot' && (
          <div className="mb-4 flex rounded-lg border border-[#24252F] bg-[#0E0F12] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login')
                setError('')
              }}
              className={`flex-1 rounded-md py-1.5 text-[12px] font-medium transition-all cursor-pointer ${
                tab === 'login'
                  ? 'bg-[#22242D] text-white shadow-xs'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register')
                setError('')
              }}
              className={`flex-1 rounded-md py-1.5 text-[12px] font-medium transition-all cursor-pointer ${
                tab === 'register'
                  ? 'bg-[#22242D] text-white shadow-xs'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Create Account
            </button>
          </div>
        )}

        {/* Alerts */}
        {error && (
          <div className="mb-3.5 flex items-start gap-2 rounded-lg border border-red-900/40 bg-red-950/30 p-2.5 text-[12px] text-red-300">
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-red-400" />
            <span className="flex-1 leading-snug">{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-3.5 flex items-start gap-2 rounded-lg border border-emerald-900/40 bg-emerald-950/30 p-2.5 text-[12px] text-emerald-300">
            <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-400" />
            <span className="flex-1 leading-snug">{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === 'register' && (
            <div>
              <label className="mb-1 block text-[11px] font-medium text-zinc-400">
                Full Name
              </label>
              <div className="flex items-center gap-2 rounded-lg border border-[#2A2B35] bg-[#111216] px-3 py-2 transition-colors focus-within:border-[#3E4152]">
                <User size={14} className="text-zinc-500" />
                <input
                  type="text"
                  placeholder="e.g. Alex Morgan"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-transparent text-[13px] text-zinc-100 placeholder:text-zinc-600 outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-[11px] font-medium text-zinc-400">
              Email Address
            </label>
            <div className="flex items-center gap-2 rounded-lg border border-[#2A2B35] bg-[#111216] px-3 py-2 transition-colors focus-within:border-[#3E4152]">
              <Mail size={14} className="text-zinc-500" />
              <input
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-transparent text-[13px] text-zinc-100 placeholder:text-zinc-600 outline-none"
              />
            </div>
          </div>

          {tab !== 'forgot' && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-medium text-zinc-400">
                  Password
                </label>
                {tab === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab('forgot')
                      setError('')
                      setSuccessMsg('')
                    }}
                    className="text-[11px] text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-[#2A2B35] bg-[#111216] px-3 py-2 transition-colors focus-within:border-[#3E4152]">
                <Lock size={14} className="text-zinc-500" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full bg-transparent text-[13px] text-zinc-100 placeholder:text-zinc-600 outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-white py-2.5 px-4 text-[13px] font-semibold text-black hover:bg-zinc-200 active:scale-[0.98] transition-all cursor-pointer shadow-sm disabled:opacity-50"
          >
            {loading ? (
              <Loader2 size={16} className="animate-spin text-black" />
            ) : (
              <>
                <span>
                  {tab === 'login' && 'Sign In to TaskFlow'}
                  {tab === 'register' && 'Create Free Account'}
                  {tab === 'forgot' && 'Send Reset Link'}
                </span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </form>

        {/* Bottom Switcher for Forgot mode */}
        {tab === 'forgot' && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setTab('login')
                setError('')
                setSuccessMsg('')
              }}
              className="text-[12px] font-medium text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              ← Back to Sign In
            </button>
          </div>
        )}

        {/* Security badge */}
        <div className="mt-5 border-t border-[#20212B] pt-3 text-center">
          <span className="text-[10px] text-zinc-500 flex items-center justify-center gap-1">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Powered by Firebase Cloud Firestore & Authentication
          </span>
        </div>
      </div>
    </div>
  )
}
