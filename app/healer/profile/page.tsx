'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function HealerProfilePage() {
  const supabase = createClient()

  // Hidden inputs refs
  const pfpInputRef = useRef<HTMLInputElement>(null)
  const bannerInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)

  // Loading and error states
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Cloudinary upload states
  const [uploadingPfp, setUploadingPfp] = useState(false)
  const [uploadingBanner, setUploadingBanner] = useState(false)
  const [uploadingGallery, setUploadingGallery] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)

  // Form states (users table)
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [pfp, setPfp] = useState<string | null>(null)
  const [viewPfpModal, setViewPfpModal] = useState(false)

  // Form states (tutors table)
  const [bio, setBio] = useState('')
  const [experience, setExperience] = useState<number>(0)
  const [language, setLanguage] = useState('')
  const [field, setField] = useState('')
  const [videoUrl, setVideoUrl] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [gallery, setGallery] = useState<string[]>([])
  
  // Read-only stats from tutors table
  const [rating, setRating] = useState('5.0')
  const [totalReviews, setTotalReviews] = useState(0)

  // Cloudinary upload function
  async function uploadImage(file: File, type: 'pfp' | 'banner' | 'gallery') {
    if (type === 'pfp') setUploadingPfp(true)
    else if (type === 'banner') setUploadingBanner(true)
    else setUploadingGallery(true)
    setMessage(null)

    try {
      // 1. Fetch Cloudinary signature from API route
      const res = await fetch('/api/cloudinary-sign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folder: type === 'pfp' ? 'healer-avatars' : type === 'banner' ? 'healer-banners' : 'healer-gallery',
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
        throw new Error('Please configure your Cloudinary credentials (cloud name, API key, API secret) in your .env file to enable direct local uploads.')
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

      // 4. Update corresponding state
      if (type === 'pfp') {
        setPfp(secureUrl)
        setMessage({ type: 'success', text: 'Avatar uploaded successfully! Remember to save your profile changes.' })
      } else if (type === 'banner') {
        setImageUrl(secureUrl)
        setMessage({ type: 'success', text: 'Showcase banner uploaded successfully! Remember to save your profile changes.' })
      } else {
        setGallery(prev => [...prev, secureUrl])
        setMessage({ type: 'success', text: 'Gallery image uploaded! Remember to save your profile changes.' })
      }
    } catch (err: any) {
      console.error('Cloudinary direct upload failed:', err)
      setMessage({ type: 'error', text: err.message || 'Image upload failed. Please try again.' })
    } finally {
      if (type === 'pfp') setUploadingPfp(false)
      else if (type === 'banner') setUploadingBanner(false)
      else setUploadingGallery(false)
    }
  }

  const handlePfpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      uploadImage(file, 'pfp')
    }
  }

  const handleBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      uploadImage(file, 'banner')
    }
  }

  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        uploadImage(files[i], 'gallery')
      }
    }
  }

  const removeGalleryImage = (indexToRemove: number) => {
    setGallery(prev => prev.filter((_, idx) => idx !== indexToRemove))
    setMessage({ type: 'success', text: 'Removed gallery image. Remember to save changes.' })
  }

  useEffect(() => {
    async function loadProfile() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) return
        setUserId(session.user.id)

        // 1. Fetch user record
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

        // 2. Fetch tutor record
        let { data: tutorRecord, error: tutorError } = await supabase
          .from('tutors')
          .select('*')
          .eq('user_id', session.user.id)
          .maybeSingle()

        // 3. Skeleton auto-creation if no record exists
        if (!tutorRecord) {
          console.log('No tutor record found, auto-creating skeleton record...')
          const { data: newTutor, error: insertError } = await supabase
            .from('tutors')
            .insert({
              user_id: session.user.id,
              username: userProfile.username,
              bio: '',
              experience: 0,
              language: 'English',
              field: '',
              rating: 5.0,
              total_reviews: 0,
              gallery: []
            })
            .select()
            .single()

          if (insertError) {
            console.error('Error creating skeleton tutor profile:', insertError)
          } else {
            tutorRecord = newTutor
          }
        }

        if (tutorRecord) {
          setBio(tutorRecord.bio || '')
          setExperience(tutorRecord.experience || 0)
          setLanguage(tutorRecord.language || 'English')
          setField(tutorRecord.field || '')
          setVideoUrl(tutorRecord.video_url || '')
          setImageUrl(tutorRecord.image_url || '')
          setGallery(tutorRecord.gallery || [])

          // Fetch actual reviews strictly from the database
          const { data: reviewsData } = await supabase
            .from('reviews')
            .select('rating')
            .eq('tutor_id', tutorRecord.id)

          const reviewsList = reviewsData || []
          const reviewsCount = reviewsList.length
          const avgRating = reviewsCount > 0 
            ? (reviewsList.reduce((sum: number, r: any) => sum + Number(r.rating || 0), 0) / reviewsCount).toFixed(1)
            : '0.0'

          setRating(avgRating)
          setTotalReviews(reviewsCount)
        }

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

      // 1. Update public.users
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

      // 2. Update public.tutors
      const { error: tutorUpdateError } = await supabase
        .from('tutors')
        .update({
          bio: bio.trim(),
          experience: Number(experience) || 0,
          language: language.trim(),
          field: field.trim(),
          video_url: videoUrl.trim(),
          image_url: imageUrl.trim(),
          gallery: gallery
        })
        .eq('user_id', session.user.id)

      if (tutorUpdateError) {
        throw new Error(`Healer settings update failed: ${tutorUpdateError.message}`)
      }

      setMessage({ type: 'success', text: 'Healer profile updated successfully! ✓' })
      
      // Auto-clear success message after 4s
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
        <div className="h-96 bg-white/5 rounded-2xl animate-pulse" />
      </div>
    )
  }

  const labelCls = "text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block"
  const inputCls = "w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white placeholder:text-white/20 focus:outline-none focus:border-amber-400/40 focus:bg-white/[0.05] transition-all text-sm"
  const readOnlyInputCls = "w-full bg-white/[0.01] border border-white/[0.03] rounded-xl px-4 py-3 text-white/40 cursor-not-allowed text-sm focus:outline-none"

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 pb-16">
      {/* Header Title */}
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white" style={{ fontFamily: "'Georgia', serif" }}>
          Healer Profile
        </h1>
        <p className="text-white/40 text-sm mt-1">Configure your mystical profile, fields of expertise, and bio details.</p>
      </div>

      {/* Main Profile Summary Card */}
      <div className="bg-gradient-to-r from-white/[0.03] to-white/[0.01] border border-white/10 rounded-2xl p-6 backdrop-blur-md flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex flex-col md:flex-row items-center gap-6">
          {/* Avatar with hover controls */}
          <div className="relative group">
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
                  {name.charAt(0) || 'H'}
                </span>
              )}

              {/* Hover Actions Menu */}
              <div className="absolute inset-0 bg-black/80 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-all duration-200 z-10">
                {pfp ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setViewPfpModal(true);
                    }}
                    className="text-[10px] font-bold text-amber-300 hover:text-white uppercase tracking-wider transition-colors px-3 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                  >
                    View 👁️
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      pfpInputRef.current?.click();
                    }}
                    className="text-[10px] font-bold text-emerald-400 hover:text-white uppercase tracking-wider transition-colors px-3 py-1 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 cursor-pointer"
                  >
                    Upload 📤
                  </button>
                )}
              </div>

              {/* Loader */}
              {uploadingPfp && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-20">
                  <span className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
          </div>

          <div className="text-center md:text-left space-y-1.5">
            <div className="flex flex-col md:flex-row md:items-center gap-2">
              <h2 className="text-xl font-bold text-white">{name || 'Your Name'}</h2>
              <span className="inline-flex self-center md:self-auto items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-amber-400/10 text-amber-300 border border-amber-400/20 uppercase tracking-widest">
                ✨ {field || 'Spiritual Healer'}
              </span>
            </div>
            <p className="text-white/40 text-sm">@{username}</p>
            
            {/* Embedded stats */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs mt-2 text-white/60">
              <span className="flex items-center gap-0.5 bg-white/5 px-3 py-1.5 rounded-xl">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span key={i} className={i < Math.round(Number(rating) || 5.0) ? "text-red-500" : "text-white/10"}>
                    ❤️
                  </span>
                ))}
              </span>
              <span className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-xl">
                <span>💬</span> {totalReviews} reviews
              </span>
              <span className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-xl">
                <span>⏳</span> {experience} years experience
              </span>
            </div>
          </div>
        </div>

        {/* Live Status indicator */}
        <div className="bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 rounded-2xl text-center shrink-0">
          <div className="flex items-center gap-2 justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Profile Live</span>
          </div>
          <span className="text-[10px] text-emerald-400/60 mt-0.5 block">Visible to seekers</span>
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
      <form onSubmit={handleSave} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Card: Personal Credentials */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300/80 mb-2">
              Credentials & Contact
            </h3>
            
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

          {/* Card: Mystical Specialization */}
          <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300/80 mb-2">
              Practice Specialization
            </h3>

            <div>
              <label className={labelCls}>Field of Expertise</label>
              <input
                type="text"
                required
                value={field}
                onChange={e => setField(e.target.value)}
                placeholder="e.g. Reiki, Tarot Reading, Sound Healing"
                className={inputCls}
              />
              <span className="text-[10px] text-white/30 mt-1 block">Your main healing core visible to seekers</span>
            </div>

            <div>
              <label className={labelCls}>Years of Experience</label>
              <input
                type="number"
                min={0}
                required
                value={experience === 0 ? '' : experience}
                onChange={e => setExperience(Math.max(0, parseInt(e.target.value) || 0))}
                placeholder="e.g. 5"
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Languages Spoken</label>
              <input
                type="text"
                required
                value={language}
                onChange={e => setLanguage(e.target.value)}
                placeholder="e.g. English, Spanish, Sanskrit"
                className={inputCls}
              />
              <span className="text-[10px] text-white/30 mt-1 block">Separate multiple languages with commas</span>
            </div>

            <div>
              <label className={labelCls}>Avatar Image URL</label>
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
              <span className="text-[10px] text-white/30 mt-1 block">Paste an image URL or click to upload from local storage</span>
            </div>
          </div>
        </div>

        {/* Section: Biography */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300/80 mb-2">
            Mystical Biography
          </h3>
          <div>
            <label className={labelCls}>Your Journey & Bio</label>
            <textarea
              rows={5}
              required
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Tell seekers about your spiritual journey, training, credentials, and how you guide others towards cosmic alignment..."
              className={`${inputCls} resize-none leading-relaxed font-serif text-sm bg-white/[0.02]`}
            />
          </div>
        </div>

        {/* Section: Showcase Media */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300/80 mb-2">
            Introductory Presentation
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelCls}>Introduction YouTube Video URL</label>
              <input
                type="url"
                value={videoUrl}
                onChange={e => setVideoUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className={inputCls}
              />
              <span className="text-[10px] text-white/30 mt-1 block">A video clip welcoming seekers to your realm</span>
              {videoUrl && (
                <div className="mt-4 border border-white/5 rounded-xl overflow-hidden aspect-video bg-zinc-950">
                  <iframe
                    className="w-full h-full"
                    src={videoUrl.includes('watch?v=') ? `https://www.youtube.com/embed/${videoUrl.split('watch?v=')[1]?.split('&')[0]}` : videoUrl.includes('youtu.be/') ? `https://www.youtube.com/embed/${videoUrl.split('youtu.be/')[1]?.split('?')[0]}` : videoUrl}
                    allowFullScreen
                  />
                </div>
              )}
            </div>
            
            <div>
              <label className={labelCls}>Profile Showcase Banner</label>
              <input
                type="file"
                ref={bannerInputRef}
                onChange={handleBannerChange}
                accept="image/*"
                className="hidden"
              />
              {imageUrl ? (
                <div className="space-y-2">
                  <div className="relative rounded-xl overflow-hidden border border-white/5 group h-32 bg-zinc-950/40">
                    <img src={imageUrl} alt="Banner Preview" className="w-full h-full object-cover group-hover:scale-[1.02] transition-all duration-300" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-all duration-200">
                      <button
                        type="button"
                        onClick={() => bannerInputRef.current?.click()}
                        className="px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-black text-xs font-semibold rounded-lg transition-all cursor-pointer border-none"
                      >
                        Replace Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="px-3 py-1.5 bg-red-500/80 hover:bg-red-500 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer border-none"
                      >
                        Remove
                      </button>
                    </div>
                    {uploadingBanner && (
                      <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                        <span className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                  <input
                    type="url"
                    value={imageUrl}
                    onChange={e => setImageUrl(e.target.value)}
                    placeholder="Or paste a banner image URL..."
                    className={inputCls}
                  />
                </div>
              ) : (
                <div
                  onClick={() => bannerInputRef.current?.click()}
                  className="border border-dashed border-white/10 hover:border-amber-400/30 bg-white/[0.01] hover:bg-white/[0.03] rounded-xl h-32 flex flex-col items-center justify-center gap-2 cursor-pointer transition-all relative text-center"
                >
                  {uploadingBanner ? (
                    <span className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span className="text-2xl">🌌</span>
                      <span className="text-xs text-white/60">Upload local storage banner image</span>
                      <span className="text-[10px] text-white/30">PNG, JPG, WebP up to 5MB</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>



        {/* Actions Button */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-8 py-3.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-semibold rounded-xl transition-all text-sm flex items-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(251,191,36,0.15)] focus:ring-2 focus:ring-amber-400/50"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                Updating Healer Profile…
              </>
            ) : (
              <>
                <span>✨</span> Save Profile Changes →
              </>
            )}
          </button>
        </div>
      </form>

      {/* PFP View Modal */}
      {viewPfpModal && pfp && (
        <div 
          className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4"
          onClick={() => setViewPfpModal(false)}
        >
          <div className="relative max-w-sm w-full bg-zinc-900 border border-white/10 rounded-2xl p-6 flex flex-col items-center gap-4 shadow-2xl animate-in fade-in zoom-in duration-200" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setViewPfpModal(false)}
              className="absolute top-4 right-4 text-white/40 hover:text-white text-xl cursor-pointer"
            >
              ✕
            </button>
            <h3 className="text-white font-serif text-base font-semibold">{name || 'Healer'}'s Avatar</h3>
            <div className="w-64 h-64 rounded-full overflow-hidden border-2 border-amber-400/20 bg-zinc-950 flex items-center justify-center">
              <img src={pfp} alt={name} className="w-full h-full object-cover" />
            </div>
            {/* Action buttons inside the modal */}
            <div className="flex items-center gap-3 w-full mt-2">
              <button 
                type="button"
                onClick={() => {
                  pfpInputRef.current?.click();
                  setViewPfpModal(false); // Close modal when starting update
                }}
                className="flex-1 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider rounded-xl border border-emerald-500/20 cursor-pointer transition-all text-center"
              >
                Update ✏️
              </button>
              <button 
                type="button"
                onClick={() => {
                  setPfp(null);
                  setViewPfpModal(false);
                  setMessage({ type: 'success', text: 'Avatar removed. Remember to save changes.' });
                }}
                className="flex-1 px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 text-xs font-semibold uppercase tracking-wider rounded-xl border border-rose-500/20 cursor-pointer transition-all text-center"
              >
                Delete 🗑️
              </button>
            </div>

            <button 
              onClick={() => setViewPfpModal(false)}
              className="w-full py-2 bg-white/5 hover:bg-white/10 text-white rounded-xl text-xs uppercase tracking-wider border border-white/10 cursor-pointer transition-all mt-1"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

