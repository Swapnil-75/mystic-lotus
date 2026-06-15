'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Role = 'seeker' | 'healer'

export default function SignupPage() {
  const router = useRouter()
  const supabase = createClient()

  // Form fields
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('seeker')
  const [phone, setPhone] = useState('')
  const verifiedPhoneRef = useRef<string>('')

  // OTP state
  const [showOtpModal, setShowOtpModal] = useState(false)
  const [phoneVerified, setPhoneVerified] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')

  // UI state
  const [sendingOtp, setSendingOtp] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [registering, setRegistering] = useState(false)
  const [formError, setFormError] = useState('')

  const inputCls = "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/25 focus:outline-none focus:border-amber-400/50 transition-all text-sm"
  const labelCls = "text-white/60 text-xs uppercase tracking-widest mb-2 block"

  // ── Validate form → send OTP silently → show modal ────────────────────────
  async function handleSendOtp() {
    setFormError('')

    if (!name.trim()) return setFormError('Please enter your full name.')
    if (!username.trim()) return setFormError('Please enter a username.')
    if (!email.trim()) return setFormError('Please enter your email.')
    if (password.length < 8) return setFormError('Password must be at least 8 characters.')

    const formatted = phone.trim().startsWith('+') ? phone.trim() : `+${phone.trim()}`
    if (formatted.length < 10) return setFormError('Enter a valid phone number with country code.')

    setSendingOtp(true)

    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone: formatted,
        options: { channel: 'sms' },
      })

      setSendingOtp(false)

      if (error) return setFormError(error.message)
    } catch (err: any) {
      setSendingOtp(false)
      return setFormError(err.message || 'Connection failed. Please check your internet connection or ad-blocker.')
    }

    setPhone(formatted)
    setOtp('')
    setOtpError('')
    setShowOtpModal(true)
  }

  // ── Verify OTP inside modal ───────────────────────────────────────────────
  async function handleVerifyOtp() {
    setOtpError('')
    if (otp.length !== 6) return setOtpError('Enter the 6-digit code.')

    setVerifying(true)

    try {
      const { error } = await supabase.auth.verifyOtp({
        phone,
        token: otp,
        type: 'sms',
      })

      if (error) {
        setVerifying(false)
        return setOtpError('Invalid or expired code. Try again.')
      }
    } catch (err: any) {
      setVerifying(false)
      return setOtpError(err.message || 'Network error verifying code.')
    }

    // Sign out temp OTP session
    await supabase.auth.signOut()
    verifiedPhoneRef.current = phone
    setVerifying(false)
    setPhoneVerified(true)   // ← unlocks Create Account button
    setShowOtpModal(false)
  }

  // ── Create account — only reachable after phone verified ─────────────────
  async function handleCreateAccount() {
    const confirmedPhone = verifiedPhoneRef.current
    setFormError('')
    setRegistering(true)

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      phone,
      options: {
        data: {
          name: name.trim(),
          username: username.trim().toLowerCase(),
          role,
          phone: confirmedPhone,
        },
      },
    })

    if (signUpError || !data.user) {
      setRegistering(false)
      return setFormError(signUpError?.message ?? 'Registration failed. Please try again.')
    }

    // Insert into public.users
const { error: dbError } = await supabase.from('users').insert({
  user_id: data.user.id,
  email: email.trim(),
  name: name.trim(),
  username: username.trim().toLowerCase(),
  role,
  phone: confirmedPhone, 
  created_at: new Date().toISOString(),
})

if (dbError) {
  
  console.error('❌ DB insert failed:', JSON.stringify(dbError))
  setFormError('Profile save failed: ' + dbError.message)  // show on screen
  setRegistering(false)
  return  // stop here so you can see the error
  }
else console.log('✓ User inserted into public.users')

    setRegistering(false)

    if (role === 'healer') router.push('/healer/profile')
    else router.push('/seekers')
  }

  async function resendOtp() {
    setOtpError('')
    try {
      const { error } = await supabase.auth.signInWithOtp({
        phone,
        options: { channel: 'sms' },
      })
      if (error) setOtpError(error.message)
      else setOtpError('OTP resent ✓')
    } catch (err: any) {
      setOtpError(err.message || 'Failed to fetch. Please check your network.')
    }
  }

  return (
    <>
      {/* ── OTP Modal ─────────────────────────────────────────────────────── */}
      {showOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative w-full max-w-sm bg-[#1a1a1b] border border-white/10 rounded-2xl p-8 shadow-2xl">
            <div className="text-center mb-6">
              <div className="text-3xl mb-3">📱</div>
              <h2 className="text-white text-xl font-semibold">Verify your number</h2>
              <p className="text-white/40 text-sm mt-1">
                Code sent to <span className="text-white/70">{phone}</span>
              </p>
            </div>

            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="• • • • • •"
              value={otp}
              autoFocus
              onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setOtpError('') }}
              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 text-white placeholder:text-white/20 focus:outline-none focus:border-amber-400/50 transition-all text-center tracking-[0.6em] font-mono text-2xl mb-2"
            />

            {otpError && (
              <p className={`text-xs text-center mb-3 ${otpError.includes('✓') ? 'text-emerald-400' : 'text-red-400'}`}>
                {otpError}
              </p>
            )}

            <button
              onClick={handleVerifyOtp}
              disabled={verifying || otp.length !== 6}
              className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold py-3.5 rounded-xl transition-all text-sm mb-3"
            >
              {verifying ? 'Verifying…' : 'Confirm OTP →'}
            </button>

            <div className="flex justify-between text-xs">
              <button onClick={resendOtp} disabled={verifying}
                className="text-white/30 hover:text-white/60 transition-colors">
                Resend OTP
              </button>
              <button onClick={() => { setShowOtpModal(false); setOtp('') }} disabled={verifying}
                className="text-white/30 hover:text-white/60 transition-colors">
                ← Back
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Main page ─────────────────────────────────────────────────────── */}
      <main className="min-h-screen bg-[#0e0e0f] flex items-center justify-center p-4 py-10">
        <div className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-amber-500/5 blur-[120px]" />
          <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-emerald-500/5 blur-[100px]" />
        </div>

        <div className="relative w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 mb-4">
              <span className="text-2xl">🪷</span>
            </div>
            <h1 className="text-3xl font-semibold text-white tracking-tight" style={{ fontFamily: "'Georgia', serif" }}>
              Mystic Lotus
            </h1>
            <p className="text-white/40 text-sm mt-1">Create your account</p>
          </div>

          <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-8 backdrop-blur-sm space-y-5">

            {/* Role */}
            <div>
              <label className={labelCls}>I am a…</label>
              <div className="grid grid-cols-2 gap-2">
                {(['seeker', 'healer'] as Role[]).map(r => (
                  <button key={r} type="button" onClick={() => setRole(r)}
                    className={`py-3 rounded-xl border text-sm font-medium transition-all ${
                      role === r
                        ? 'bg-amber-400/15 border-amber-400/60 text-amber-300'
                        : 'bg-white/5 border-white/10 text-white/50 hover:border-white/20'
                    }`}>
                    {r === 'seeker' ? '🌿 Seeker' : '✨ Healer'}
                  </button>
                ))}
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className={labelCls}>Full Name</label>
              <input type="text" placeholder="Your name" value={name}
                onChange={e => { setName(e.target.value); setPhoneVerified(false) }}
                className={inputCls} />
            </div>

            {/* Username */}
            <div>
              <label className={labelCls}>Username</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 text-sm">@</span>
                <input type="text" placeholder="yourhandle" value={username}
                  onChange={e => { setUsername(e.target.value); setPhoneVerified(false) }}
                  className={`${inputCls} pl-8`} />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" placeholder="you@example.com" value={email}
                onChange={e => { setEmail(e.target.value); setPhoneVerified(false) }}
                className={inputCls} />
            </div>

            {/* Password */}
            <div>
              <label className={labelCls}>Password</label>
              <input type="password" placeholder="Min. 8 characters" value={password}
                onChange={e => { setPassword(e.target.value); setPhoneVerified(false) }}
                className={inputCls} />
            </div>

            {/* Phone */}
            <div>
              <label className={labelCls}>Phone Number</label>
              <input type="tel" placeholder="+91 98765 43210" value={phone}
                onChange={e => { setPhone(e.target.value); setPhoneVerified(false) }}
                className={inputCls} />
              <p className="text-white/30 text-xs mt-1">Include country code · e.g. +91 for India</p>
            </div>

            {formError && <p className="text-red-400 text-sm">{formError}</p>}

            {/* Phone verified badge */}
            {phoneVerified && (
              <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-3">
                <span className="text-emerald-400 text-lg">✓</span>
                <div>
                  <p className="text-emerald-400 text-sm font-medium">Phone verified</p>
                  <p className="text-emerald-400/60 text-xs">{phone}</p>
                </div>
              </div>
            )}

            {/* Verify phone button — shown when not yet verified */}
            {!phoneVerified && (
              <button
                onClick={handleSendOtp}
                disabled={sendingOtp}
                className="w-full bg-white/5 hover:bg-white/10 disabled:opacity-50 border border-white/10 text-white/70 font-medium py-3 rounded-xl transition-all text-sm"
              >
                {sendingOtp ? 'Sending OTP…' : '📱 Verify Phone Number'}
              </button>
            )}

            {/* Create Account — visible always, clickable only after verified */}
            <button
              onClick={handleCreateAccount}
              disabled={!phoneVerified || registering}
              className={`w-full font-semibold py-3.5 rounded-xl transition-all text-sm ${
                phoneVerified
                  ? 'bg-amber-400 hover:bg-amber-300 text-black cursor-pointer'
                  : 'bg-amber-400/30 text-black/40 cursor-not-allowed'
              }`}
            >
              {registering ? 'Creating account…' : 'Create Account →'}
            </button>

            <p className="text-center text-white/30 text-xs">
              Already have an account?{' '}
              <a href="/auth/login" className="text-amber-400 hover:underline">Sign in</a>
            </p>
          </div>

          <p className="text-center text-white/20 text-xs mt-6">
            By signing up you agree to our Terms & Privacy Policy
          </p>
        </div>
      </main>
    </>
  )
}
