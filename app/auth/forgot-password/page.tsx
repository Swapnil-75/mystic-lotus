'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '../../../lib/supabase/client'

type Step = 'email' | 'otp' | 'newpassword'

export default function ForgotPasswordPage() {
  const router = useRouter()
  const supabase = createClient()

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const verifiedPhoneRef = useRef<string>('')
  const maskedPhoneRef = useRef<string>('')  // e.g. "+91 ******3210"

  const inputCls = "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-white/25 focus:outline-none focus:border-amber-400/50 transition-all text-sm"
  const labelCls = "text-white/60 text-xs uppercase tracking-widest mb-2 block"

  // ── Step 1: Lookup email → get phone → send OTP ──────────────────────────
  async function handleSendOtp() {
    setError('')
    if (!email.trim()) return setError('Please enter your email.')

    setLoading(true)

    // Find phone linked to this email using our database RPC (to bypass Row Level Security)
    const { data: rpcData, error: rpcError } = await supabase
      .rpc('get_phone_by_email', { email_input: email.trim().toLowerCase() })

    const phone = rpcData?.[0]?.phone

    if (rpcError || !phone) {
      setLoading(false)
      return setError('No account found with this email.')
    }

    // Send OTP to their registered phone
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone,
      options: { channel: 'sms' },
    })

    if (otpError) {
      setLoading(false)
      return setError(otpError.message)
    }

    // Store phone, show masked version e.g. +91 ******3210
    verifiedPhoneRef.current = phone
    maskedPhoneRef.current = phone.slice(0, 3) + '******' + phone.slice(-4)

    setLoading(false)
    setStep('otp')
  }

  // ── Step 2: Verify OTP ────────────────────────────────────────────────────
  async function handleVerifyOtp() {
    setError('')
    setSuccess('')
    if (otp.length !== 6) return setError('Enter the 6-digit code.')

    setLoading(true)

    const { error: verifyError } = await supabase.auth.verifyOtp({
      phone: verifiedPhoneRef.current,
      token: otp,
      type: 'sms',
    })

    if (verifyError) {
      setLoading(false)
      return setError('Invalid or expired code. Try again.')
    }

    setLoading(false)
    setStep('newpassword')
  }

  // ── Step 3: Update password ───────────────────────────────────────────────
  async function handleUpdatePassword() {
    setError('')
    if (newPassword.length < 8) return setError('Password must be at least 8 characters.')
    if (newPassword !== confirmPassword) return setError('Passwords do not match.')

    setLoading(true)

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    })

    if (updateError) {
      setLoading(false)
      return setError(updateError.message)
    }

    await supabase.auth.signOut()
    setLoading(false)
    setSuccess('Password updated! Redirecting to login…')
    setTimeout(() => router.push('/auth/login'), 2000)
  }

  async function resendOtp() {
    setError('')
    setSuccess('')
    const { error } = await supabase.auth.signInWithOtp({
      phone: verifiedPhoneRef.current,
      options: { channel: 'sms' },
    })
    if (error) setError(error.message)
    else setSuccess('OTP resent ✓')
  }

  return (
    <main className="min-h-screen bg-[#0e0e0f] flex items-center justify-center p-4">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full bg-amber-500/5 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-400/10 border border-amber-400/20 mb-4">
            <span className="text-2xl">🪷</span>
          </div>
          <h1 className="text-3xl font-semibold text-white tracking-tight" style={{ fontFamily: "'Georgia', serif" }}>
            {step === 'email' && 'Forgot Password'}
            {step === 'otp' && 'Verify Phone'}
            {step === 'newpassword' && 'New Password'}
          </h1>
          <p className="text-white/40 text-sm mt-1">
            {step === 'email' && 'Enter your registered email'}
            {step === 'otp' && `OTP sent to ${maskedPhoneRef.current}`}
            {step === 'newpassword' && 'Choose a strong new password'}
          </p>
        </div>

        <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-8 backdrop-blur-sm space-y-4">

          {/* ── Step 1: Email ── */}
          {step === 'email' && (
            <>
              <div>
                <label className={labelCls}>Email Address</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  autoFocus
                  onChange={e => { setEmail(e.target.value); setError('') }}
                  onKeyDown={e => e.key === 'Enter' && handleSendOtp()}
                  className={inputCls}
                />
                <p className="text-white/30 text-xs mt-1">
                  We'll send an OTP to your registered phone number
                </p>
              </div>

              {error && <p className="text-red-400 text-sm">{error}</p>}

              <button onClick={handleSendOtp} disabled={loading}
                className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-semibold py-3.5 rounded-xl transition-all text-sm">
                {loading ? 'Looking up account…' : 'Send OTP →'}
              </button>
            </>
          )}

          {/* ── Step 2: OTP ── */}
          {step === 'otp' && (
            <>
              <p className="text-white/50 text-sm text-center">
                Enter the 6-digit code sent to{' '}
                <span className="text-white/80">{maskedPhoneRef.current}</span>
              </p>

              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="• • • • • •"
                value={otp}
                autoFocus
                onChange={e => { setOtp(e.target.value.replace(/\D/g, '')); setError('') }}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-4 text-white placeholder:text-white/20 focus:outline-none focus:border-amber-400/50 transition-all text-center tracking-[0.6em] font-mono text-2xl"
              />

              {error && <p className="text-red-400 text-sm text-center">{error}</p>}
              {success && <p className="text-emerald-400 text-sm text-center">{success}</p>}

              <button onClick={handleVerifyOtp} disabled={loading || otp.length !== 6}
                className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-semibold py-3.5 rounded-xl transition-all text-sm">
                {loading ? 'Verifying…' : 'Confirm OTP →'}
              </button>

              <div className="flex justify-between text-xs">
                <button onClick={resendOtp} disabled={loading}
                  className="text-white/30 hover:text-white/60 transition-colors">
                  Resend OTP
                </button>
                <button onClick={() => { setStep('email'); setOtp('') }}
                  className="text-white/30 hover:text-white/60 transition-colors">
                  ← Back
                </button>
              </div>
            </>
          )}

          {/* ── Step 3: New Password ── */}
          {step === 'newpassword' && (
            <>
              <div>
                <label className={labelCls}>New Password</label>
                <input type="password" placeholder="Min. 8 characters" value={newPassword}
                  onChange={e => { setNewPassword(e.target.value); setError('') }}
                  className={inputCls} />
              </div>

              <div>
                <label className={labelCls}>Confirm Password</label>
                <input type="password" placeholder="Repeat password" value={confirmPassword}
                  onChange={e => { setConfirmPassword(e.target.value); setError('') }}
                  onKeyDown={e => e.key === 'Enter' && handleUpdatePassword()}
                  className={inputCls} />
              </div>

              {error && <p className="text-red-400 text-sm">{error}</p>}
              {success && <p className="text-emerald-400 text-sm">{success}</p>}

              <button onClick={handleUpdatePassword} disabled={loading}
                className="w-full bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-semibold py-3.5 rounded-xl transition-all text-sm">
                {loading ? 'Updating…' : 'Update Password →'}
              </button>
            </>
          )}

          <p className="text-center text-white/30 text-xs">
            Remember it?{' '}
            <a href="/auth/login" className="text-amber-400 hover:underline">Sign in</a>
          </p>
        </div>
      </div>
    </main>
  )