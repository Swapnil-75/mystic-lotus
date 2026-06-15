'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../../lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
  )

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function login() {
    setError('')
    if (!email || !password) return setError('Please fill in all fields.')
    setLoading(true)

    const { data, error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (loginError || !data.user) {
      setLoading(false)
      return setError('Invalid email or password.')
    }

    // Fetch role from public.users to redirect correctly
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('user_id', data.user.id)
      .single()

    setLoading(false)

    if (profile?.role === 'healer') {
      router.push('/healer/profile')
    } else {
      router.push('/seekers')
    }
  }

  return (
    <main className="min-h-screen bg-[#0e0e0f] flex items-center justify-center p-4">
      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-amber-500/5 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 mb-4">
            <span className="text-2xl">🪷</span>
          </div>
          <h1
            className="text-3xl font-semibold text-white tracking-tight"
            style={{ fontFamily: "'Georgia', serif" }}
          >
            Welcome back
          </h1>
          <p className="text-white/40 text-sm mt-1">Sign in to Mystic Lotus</p>
        </div>

        <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-8 backdrop-blur-sm space-y-4">
          <div>
            <label className="text-white/60 text-xs uppercase tracking-widest mb-2 block">
              Email
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => { setError(''); setEmail(e.target.value) }}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-white/25 focus:outline-none focus:border-amber-400/50 transition-all text-sm"
            />
          </div>

          <div>
            <label className="text-white/60 text-xs uppercase tracking-widest mb-2 block">
              Password
            </label>
            <input
              type="password"
              placeholder="Your password"
              value={password}
              onChange={e => { setError(''); setPassword(e.target.value) }}
              onKeyDown={e => e.key === 'Enter' && login()}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-white/25 focus:outline-none focus:border-amber-400/50 transition-all text-sm"
            />
          </div>
          <div className="text-right -mt-2">
  <a href="/auth/forgot-password" className="text-white/30 hover:text-amber-400 text-xs transition-colors">
    Forgot password?
  </a>
</div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            onClick={login}
            disabled={loading}
            className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-semibold py-3.5 rounded-xl transition-all text-sm"
          >
            {loading ? 'Signing in…' : 'Sign In →'}
          </button>

          <p className="text-center text-white/30 text-xs">
            Don't have an account?{' '}
            <a href="/auth/signup" className="text-amber-400 hover:underline">
              Sign up
            </a>
          </p>
        </div>
      </div>
    </main>
  )
}
