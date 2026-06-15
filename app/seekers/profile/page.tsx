'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function SeekerProfilePage() {
  const supabase = createClient()
  const pfpInputRef = useRef<HTMLInputElement>(null)

  // Loading and error states
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Cloudinary upload state
  const [uploadingPfp, setUploadingPfp] = useState(false)

  // Form states (users table)
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [pfp, setPfp] = useState<string | null>(null)

  // Cloudinary upload function
  async function uploadImage(file: File) {
    setUploadingPfp(true)
    setMessage(null)

    try {
      // 1. Fetch Cloudinary signature from API route
      const res = await fetch('/api/cloudinary-sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: 'seeker-avatars',
          format: 'webp',
          transformation: 'q_auto,f_auto'
        })
      })

      if (!res.ok) {
        const errData = await res.json()
        throw new Error(errData.error || 'Failed to fetch Cloudinary signature parameters')
      }

      const { signature, timestamp, folder, format, transformation, cloudName, apiKey } = await res.json()

      // Fallback check if Cloudinary settings are missing in .env
      if (!cloudName || cloudName === 'your_cloud_name' || !apiKey || apiKey === 'your_api_key') {
        throw new Error('Please configure your Cloudinary credentials in your .env file to enable uploads.')
      }

      // 2. Prepare Form Data
      const formData = new FormData()
      formData.append('file', file)
      formData.append('api_key', apiKey)
      formData.append('timestamp', timestamp.toString())
      formData.append('signature', signature)
      formData.append('folder', folder)
      formData.append('format', format)
      formData.append('transformation', transformation)

      // 3. POST direct to Cloudinary API
      const cloudinaryRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: 'POST',
        body: formData
      })

      if (!cloudinaryRes.ok) {
        const cloudErr = await cloudinaryRes.json()
        throw new Error(cloudErr.error?.message || 'Failed to upload to Cloudinary')
      }

      const cloudData = await cloudinaryRes.json()
      const secureUrl = cloudData.secure_url

      setPfp(secureUrl)
      setMessage({ type: 'success', text: 'Avatar uploaded successfully! Remember to save your profile changes.' })
    } catch (err: any) {
      console.error('Cloudinary direct upload failed:', err)
      setMessage({ type: 'error', text: err.message || 'Image upload failed. Please try again.' })
    } finally {
      setUploadingPfp(false)
    }
  }

  const handlePfpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      uploadImage(file)
    }
  }

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) return

        const { data: userProfile, error: userError } = await supabase
          .from('users')
          .select('*')
          .eq('user_id', session.user.id)
          .single()

        if (userError || !userProfile) {
          console.error('Error loading user profile:', userError)
          setMessage({ type: 'error', text: 'Failed to load user profile.' })
          setLoading(false)
          return
        }

        setName(userProfile.name || '')
        setUsername(userProfile.username || '')
        setEmail(userProfile.email || '')
        setPhone(userProfile.phone || '')
        setPfp(userProfile.pfp || null)

        setLoading(false)
      } catch (err) {
        console.error('Unexpected error loading profile:', err)
        setMessage({ type: 'error', text: 'An unexpected error occurred.' })
        setLoading(false)
      }
    }

    loadProfile()
  }, [supabase])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        setMessage({ type: 'error', text: 'Session expired. Please log in again.' })
        setSaving(false)
        return
      }

      // Update public.users
      const { error: userUpdateError } = await supabase
        .from('users')
        .update({
          name: name.trim(),
          phone: phone.trim(),
          pfp: pfp ? pfp.trim() : null
        })
        .eq('user_id', session.user.id)

      if (userUpdateError) {
        throw new Error(`User profile update failed: ${userUpdateError.message}`)
      }

      setMessage({ type: 'success', text: 'Profile updated successfully! ✓' })
      setTimeout(() => setMessage(null), 4000)
    } catch (err: any) {
      console.error('Error saving profile:', err)
      setMessage({ type: 'error', text: err.message || 'Failed to save changes.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto space-y-6">
        <div className="h-8 w-48 bg-white/5 rounded-xl animate-pulse" />
        <div className="h-4 w-64 bg-white/5 rounded-xl animate-pulse" />
        <div className="h-44 bg-white/5 rounded-2xl animate-pulse" />
      </div>
    )
  }

  const labelCls = "text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block"
  const inputCls = "w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white placeholder:text-white/20 focus:outline-none focus:border-amber-400/40 focus:bg-white/[0.05] transition-all text-sm"
  const readOnlyInputCls = "w-full bg-white/[0.01] border border-white/[0.03] rounded-xl px-4 py-3 text-white/40 cursor-not-allowed text-sm focus:outline-none"

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-8 pb-16">
      {/* Header Title */}
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white" style={{ fontFamily: "'Georgia', serif" }}>
          Seeker Profile
        </h1>
        <p className="text-white/40 text-sm mt-1">Configure your personal seeker account details and avatar settings.</p>
      </div>

      {/* Main Profile Summary Card */}
      <div className="bg-gradient-to-r from-white/[0.03] to-white/[0.01] border border-white/10 rounded-2xl p-6 backdrop-blur-md flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          {/* Avatar with click-to-upload */}
          <div className="relative group cursor-pointer" onClick={() => pfpInputRef.current?.click()} title="Click to upload profile photo">
            <input
              type="file"
              ref={pfpInputRef}
              onChange={handlePfpChange}
              accept="image/*"
              className="hidden"
            />
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-amber-400/30 to-emerald-500/30 border-2 border-white/10 flex items-center justify-center overflow-hidden relative shadow-2xl">
              {pfp ? (
                <img src={pfp} alt={name} className="w-full h-full object-cover group-hover:scale-105 transition-all duration-300" />
              ) : (
                <span className="text-3xl font-semibold text-amber-300 select-none group-hover:scale-105 transition-all duration-300">
                  {name.charAt(0) || 'S'}
                </span>
              )}

              {/* Upload Overlay */}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity duration-200">
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-300">Upload</span>
                <span className="text-[9px] text-white/60">Photo</span>
              </div>

              {/* Loader */}
              {uploadingPfp && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                  <span className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
          </div>

          <div className="text-center sm:text-left space-y-1">
            <h2 className="text-xl font-bold text-white">{name || 'Your Name'}</h2>
            <p className="text-white/40 text-sm">@{username}</p>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-semibold bg-amber-400/10 text-amber-300 border border-amber-400/20 uppercase tracking-widest mt-1">
              Seeker Account
            </span>
          </div>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
          message.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          <span className="text-lg">{message.type === 'success' ? '✓' : '⚠️'}</span>
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}

      {/* Form Content */}
      <form onSubmit={handleSave} className="space-y-6 bg-white/[0.02] border border-white/5 rounded-2xl p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300/80 mb-4">
          Personal Details
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <label className={labelCls}>Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter your name"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Contact Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="+1 234 567 890"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Email Address (Read-only)</label>
            <input
              type="email"
              disabled
              value={email}
              className={readOnlyInputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Username (Read-only)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20 text-sm">@</span>
              <input
                type="text"
                disabled
                value={username}
                className={`${readOnlyInputCls} pl-8`}
              />
            </div>
          </div>
        </div>

        <div>
          <label className={labelCls}>Profile Avatar Image URL</label>
          <div className="flex gap-2">
            <input
              type="url"
              value={pfp || ''}
              onChange={e => setPfp(e.target.value)}
              placeholder="https://example.com/avatar.jpg"
              className={`${inputCls} flex-1`}
            />
            <button
              type="button"
              onClick={() => pfpInputRef.current?.click()}
              className="px-4 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold rounded-xl border border-white/5 transition-all cursor-pointer whitespace-nowrap"
            >
              Upload File
            </button>
          </div>
        </div>

        {/* Actions Button */}
        <div className="flex justify-end pt-4 border-t border-white/5 mt-6">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-semibold rounded-xl transition-all text-sm flex items-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(251,191,36,0.15)]"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                Updating Profile…
              </>
            ) : (
              <>
                <span>✨</span> Save Profile Changes →
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
