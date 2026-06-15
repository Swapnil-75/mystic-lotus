'use client'

import { useEffect, useState, use } from 'react'
import { createClient } from '@/lib/supabase/client'


// Available energetic time slots
const TIME_SLOTS = [
  { id: 't1', label: '09:00 AM', desc: 'Golden Aura Alignment' },
  { id: 't2', label: '11:30 AM', desc: 'Solar Zenith Harmony' },
  { id: 't3', label: '02:00 PM', desc: 'Cosmic Prana Balance' },
  { id: 't4', label: '04:30 PM', desc: 'Vesper Twilight Peace' }
]

function getYouTubeEmbedUrl(url: string | null): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  const videoId = (match && match[2].length === 11) ? match[2] : null;
  return videoId ? `https://www.youtube.com/embed/${videoId}` : null;
}

interface HealerDetailPageProps {
  params: Promise<{ id: string }>
}

export default function HealerDetailPage({ params }: HealerDetailPageProps) {
  // Unwrap parameters promise using React.use()
  const { id } = use(params)
  
  const supabase = createClient()
  const [healer, setHealer] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  
  // Booking Form States
  const [groupedSlots, setGroupedSlots] = useState<{ [key: string]: any[] }>({})
  const [availableDates, setAvailableDates] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedSlotId, setSelectedSlotId] = useState<string>('')
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingError, setBookingError] = useState<string | null>(null)

  useEffect(() => {
    async function loadHealer() {
      try {
        setLoading(true)

        // 1. Check database for healer
        const { data, error } = await supabase
          .from('tutors')
          .select(`
            id,
            user_id,
            field,
            experience,
            bio,
            image_url,
            language,
            video_url,
            gallery,
            users (
              name,
              pfp,
              username
            )
          `)
          .eq('user_id', id)
          .maybeSingle()

        if (!error && data) {
          const tutorData = data as any
          const userObj = Array.isArray(tutorData.users) ? tutorData.users[0] : tutorData.users
          
          // 2. Fetch actual reviews strictly from the database
          const { data: reviewsData } = await supabase
            .from('reviews')
            .select(`
              id,
              rating,
              comments,
              created_at,
              users:learner_id (
                name,
                pfp
              )
            `)
            .eq('tutor_id', tutorData.id)
            .order('created_at', { ascending: false })

          const reviewsList = reviewsData || []
          const reviewsCount = reviewsList.length
          const avgRating = reviewsCount > 0 
            ? (reviewsList.reduce((sum: number, r: any) => sum + Number(r.rating || 0), 0) / reviewsCount).toFixed(1)
            : '0.0'

          // 3. Fetch availability slots strictly from the database
          const { data: slotsData } = await supabase
            .from('availability')
            .select('*')
            .eq('tutor_id', tutorData.id)
            .gt('end_time', new Date().toISOString())
            .order('start_time', { ascending: true })

          const rawSlots = slotsData || []
          const groupedByDate: { [key: string]: any[] } = {}
          rawSlots.forEach((slot: any) => {
            if (slot.booked_cnt >= slot.capacity) return // Skip fully booked
            const dateKey = slot.start_time.split('T')[0]
            if (!groupedByDate[dateKey]) groupedByDate[dateKey] = []
            groupedByDate[dateKey].push(slot)
          })

          const datesArray = Object.keys(groupedByDate).sort()
          setGroupedSlots(groupedByDate)
          setAvailableDates(datesArray)
          
          if (datesArray.length > 0) {
            setSelectedDate(datesArray[0])
            if (groupedByDate[datesArray[0]]?.length > 0) {
              setSelectedSlotId(groupedByDate[datesArray[0]][0].id)
            }
          }

          setHealer({
            id: tutorData.user_id,
            tutor_id: tutorData.id,
            name: userObj?.name || 'Vetted Spiritual Healer',
            username: userObj?.username || 'healer',
            field: tutorData.field || 'Energy Practitioner',
            rating: avgRating,
            reviews: reviewsCount,
            reviewsList: reviewsList,
            experience: tutorData.experience || 0,
            bio: tutorData.bio || 'Spiritual guide helping you align your inner cosmic energy.',
            avatar: userObj?.pfp || null,
            banner: tutorData.image_url || null,
            languages: tutorData.language || 'English',
            videoUrl: tutorData.video_url || null,
            gallery: tutorData.gallery || [],
            tags: tutorData.field ? [...tutorData.field.split(','), 'Vetted Healer'] : ['Mystic Alignment', 'Vetted Healer']
          })
        } else {
          setHealer(null)
        }
      } catch (err) {
        console.error('Error loading healer details:', err)
        setHealer(null)
      } finally {
        setLoading(false)
      }
    }
    loadHealer()
  }, [id, supabase])

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedSlotId) {
      setBookingError('Please select a valid time slot.')
      return
    }

    setBookingLoading(true)
    setBookingError(null)

    try {
      const { data: { user: authUser } } = await supabase.auth.getUser()
      if (!authUser) {
        setBookingError('You must be signed in to book a session. Please log in first.')
        setBookingLoading(false)
        return
      }

      // Check current slot state
      const { data: slot, error: slotErr } = await supabase
        .from('availability')
        .select('*')
        .eq('id', selectedSlotId)
        .single()

      if (slotErr || !slot) {
        throw new Error('This slot is no longer available.')
      }

      if (slot.booked_cnt >= slot.capacity) {
        throw new Error('This slot is already fully booked.')
      }

      // Create booking in DB
      const { error: bookingErr } = await supabase
        .from('bookings')
        .insert({
          tutor_id: slot.tutor_id,
          learner_id: authUser.id,
          availability_id: slot.id,
          status: 'confirmed',
          original_amount: 100,
          final_amount: 100
        })

      if (bookingErr) throw bookingErr

      // Increment booked count in DB
      const { error: updateErr } = await supabase
        .from('availability')
        .update({ booked_cnt: slot.booked_cnt + 1 })
        .eq('id', slot.id)

      if (updateErr) console.error('Failed to increment booked count:', updateErr)

      setBookingSuccess(true)
    } catch (err: any) {
      console.error('Booking failed:', err)
      setBookingError(err.message || 'Failed to complete booking. Please try again.')
    } finally {
      setBookingLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070709] text-zinc-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="w-12 h-12 border-4 border-amber-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-zinc-500 text-sm font-serif italic">Decrypting cosmic alignment paths…</p>
        </div>
      </div>
    )
  }

  if (!healer) {
    return (
      <div className="min-h-screen bg-[#070709] text-zinc-100 flex flex-col items-center justify-center p-6 text-center">
        <span className="text-4xl mb-4">🔮</span>
        <h1 className="text-2xl font-bold font-serif text-white mb-2">Realm Unreachable</h1>
        <p className="text-zinc-400 text-sm max-w-sm mb-6">The spiritual healer you are searching for has withdrawn into deep meditation or doesn't exist.</p>
        <a href="/" className="px-6 py-3 bg-amber-400 hover:bg-amber-300 text-black font-semibold rounded-xl text-xs uppercase tracking-wider transition-all">
          ← Return to Lotus Sanctuary
        </a>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col overflow-x-hidden selection:bg-amber-400 selection:text-black font-sans pb-20">
      
      {/* Decorative Aura Blurs */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-gradient-to-br from-purple-900/10 to-amber-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-1/2 left-1/4 w-[400px] h-[400px] bg-gradient-to-tr from-emerald-950/10 to-amber-500/5 rounded-full blur-[100px] pointer-events-none -z-10" />

      {/* Cover Showcase Banner */}
      <div className="w-full h-80 relative bg-zinc-950/80 overflow-hidden border-b border-white/5">
        {healer.banner ? (
          <img src={healer.banner} alt={`${healer.name} banner`} className="w-full h-full object-cover opacity-70" />
        ) : (
          <div className="w-full h-full bg-gradient-to-tr from-zinc-950 via-purple-950/40 to-amber-950/20" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-transparent to-black/40" />
        
        {/* Floating Back Link */}
        <div className="absolute top-6 left-6 z-10">
          <a 
            href="/" 
            className="inline-flex items-center gap-2 px-4 py-2 bg-black/60 hover:bg-black/90 text-zinc-300 hover:text-white border border-white/5 hover:border-amber-400/20 rounded-xl transition-all text-xs font-semibold uppercase tracking-wider backdrop-blur-md"
          >
            ← Return to Sanctuary
          </a>
        </div>
      </div>

      {/* Profile Info Overlay Panel */}
      <div className="w-full max-w-[1400px] mx-auto px-6 -mt-20 relative z-10">
        <div className="bg-zinc-950/40 border border-white/5 rounded-2xl p-6 md:p-8 backdrop-blur-xl shadow-2xl flex flex-col md:flex-row items-center md:items-end justify-between gap-6">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-6 text-center md:text-left">
            {/* Avatar circle */}
            <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-amber-400/30 bg-gradient-to-tr from-purple-900/20 to-amber-500/20 flex items-center justify-center shrink-0 shadow-2xl">
              {healer.avatar ? (
                <img src={healer.avatar} alt={healer.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl font-bold font-serif text-amber-300 select-none">
                  {healer.name.charAt(0)}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl md:text-4xl font-bold text-white font-serif tracking-tight leading-none">{healer.name}</h1>
              <p className="text-amber-300/90 text-sm font-medium">{healer.field}</p>
            </div>
          </div>

          {/* Quick Stats Block */}
          <div className="flex items-center gap-4 text-xs text-zinc-400 bg-white/[0.02] border border-white/5 px-4 py-3 rounded-2xl shrink-0">
            <span className="flex items-center gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className={i < Math.round(Number(healer.rating) || 5.0) ? "text-red-500" : "text-white/10"}>
                  ❤️
                </span>
              ))}
            </span>
            <span className="text-white/10">|</span>
            <span>💬 <span className="font-bold text-white">{healer.reviews}</span> reviews</span>
            <span className="text-white/10">|</span>
            <span>⏳ <span className="font-bold text-white">{healer.experience}</span>y experience</span>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <main className="w-full max-w-[1400px] mx-auto px-6 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Columns: Biography & Details */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Biography Card */}
          <div className="bg-zinc-950/30 border border-white/5 rounded-2xl p-6 md:p-8 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-400 font-sans">The Spiritual Journey</h2>
            <h3 className="text-xl font-bold font-serif text-white">About the Guide</h3>
            <p className="text-zinc-400 text-sm leading-relaxed font-serif italic bg-white/[0.01] border-l-2 border-amber-400/30 pl-4 py-1">
              "{healer.bio}"
            </p>
            <p className="text-zinc-400 text-xs leading-relaxed">
              Every cosmic session is designed to explore the depths of your energetic blockages, utilizing traditional spiritual disciplines mapped out to heal the modern lifestyle.
            </p>
          </div>

          {/* Introductory YouTube Video Embed */}
          {healer.videoUrl && getYouTubeEmbedUrl(healer.videoUrl) && (
            <div className="bg-zinc-950/30 border border-white/5 rounded-2xl p-6 md:p-8 space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-400 font-sans">Welcoming Presentation</h2>
              <h3 className="text-xl font-bold font-serif text-white">Hear from the Healer</h3>
              <p className="text-zinc-400 text-xs">Tune in to a recorded alignment message from your guide to align with their vibrational frequency.</p>
              <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-white/5 bg-zinc-950 shadow-2xl">
                <iframe
                  src={getYouTubeEmbedUrl(healer.videoUrl)!}
                  className="absolute inset-0 w-full h-full border-none"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title={`${healer.name} Introduction Video`}
                />
              </div>
            </div>
          )}

          {/* Practice Specifications & Languages */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Practices */}
            <div className="bg-zinc-950/30 border border-white/5 rounded-2xl p-6 space-y-4">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300">Practice Core Tags</h3>
              <div className="flex flex-wrap gap-2">
                {healer.tags.map((tag: string, index: number) => (
                  <span 
                    key={index}
                    className="bg-white/5 border border-white/5 text-[10px] text-zinc-300 uppercase tracking-widest px-3 py-1.5 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            {/* Languages */}
            <div className="bg-zinc-950/30 border border-white/5 rounded-2xl p-6 space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300">Vocal Languages</h3>
              <p className="text-zinc-300 text-sm font-medium">{healer.languages}</p>
              <p className="text-zinc-500 text-[10px] leading-relaxed">Fluent verbal communication supports clear intention channeling during voice or video alignment calls.</p>
            </div>
          </div>

          {/* Reviews List Section */}
          <div className="bg-zinc-950/30 border border-white/5 rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-400 font-sans">Seeker Alignment Reviews</h2>
                <h3 className="text-xl font-bold font-serif text-white mt-1">What the Seekers Say</h3>
              </div>
              <div className="bg-white/5 border border-white/5 px-3 py-1.5 rounded-xl text-center">
                <span className="text-base font-bold text-amber-300 font-serif">{healer.rating}</span>
                <span className="text-[10px] text-zinc-400 block">{healer.reviews} reviews</span>
              </div>
            </div>

            {healer.reviewsList && healer.reviewsList.length > 0 ? (
              <div className="space-y-4 divide-y divide-white/5">
                {healer.reviewsList.map((rev: any, index: number) => (
                  <div key={rev.id || index} className="pt-4 first:pt-0 flex gap-4 items-start">
                    <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                      {rev.users?.pfp ? (
                        <img src={rev.users.pfp} alt={rev.users.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-xs font-bold text-amber-300">
                          {rev.users?.name?.charAt(0) || 'S'}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white truncate">{rev.users?.name || 'Vetted Seeker'}</span>
                        <span className="text-[10px] text-zinc-500">
                          {rev.created_at ? new Date(rev.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span key={i} className={i < Math.round(Number(rev.rating) || 5) ? "text-red-500 text-xs" : "text-white/10 text-xs"}>
                            ❤️
                          </span>
                        ))}
                      </div>
                      <p className="text-zinc-400 text-xs leading-relaxed font-serif italic mt-1.5">
                        "{rev.comments || 'No comment provided.'}"
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 space-y-2">
                <span className="text-2xl">🕊️</span>
                <p className="text-xs text-white/60">No alignment reviews recorded in the cosmos yet.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Session Booking Sanctuary */}
        <div className="lg:col-span-1">
          <div className="bg-zinc-950/40 border border-white/5 hover:border-amber-400/10 rounded-2xl p-6 backdrop-blur-xl shadow-2xl space-y-6 sticky top-8 transition-colors duration-300">
            {bookingSuccess ? (
              // Success Screen
              <div className="text-center py-8 space-y-4 animate-fade-in">
                <span className="text-5xl block animate-bounce">✨</span>
                <h3 className="text-lg font-bold font-serif text-white">Sanctuary Alignment Scheduled</h3>
                <p className="text-zinc-400 text-xs leading-relaxed px-2">
                  Your session request with <strong>{healer.name}</strong> has been logged in the cosmos. Your guide will send joining links to your registered email shortly.
                </p>
                <div className="bg-white/5 border border-white/5 p-4 rounded-xl text-left text-xs text-zinc-300 space-y-1">
                  <p>📅 <span className="font-semibold text-white">Date:</span> {new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
                  <p>🕒 <span className="font-semibold text-white">Time:</span> {(() => {
                    const slot = (groupedSlots[selectedDate] || []).find(s => s.id === selectedSlotId)
                    if (!slot) return 'Selected slot'
                    const start = new Date(slot.start_time)
                    const end = new Date(slot.end_time)
                    return `${start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
                  })()}</p>
                  <p>💰 <span className="font-semibold text-white">Energy Exchange:</span> $100</p>
                </div>
                <button 
                  onClick={() => {
                    setBookingSuccess(false)
                    // Trigger reload or reset
                    window.location.reload()
                  }}
                  className="w-full py-3 bg-white/5 hover:bg-white/10 text-white font-semibold text-xs rounded-xl tracking-wider uppercase border border-white/5 transition-all cursor-pointer"
                >
                  Schedule Another Session
                </button>
              </div>
            ) : (
              // Booking Form
              <form onSubmit={handleBooking} className="space-y-6">
                <div>
                  <h3 className="text-base font-bold font-serif text-white">Schedule Alignment</h3>
                  <p className="text-zinc-500 text-[10px]">Select date and time to lock in your session slot.</p>
                </div>

                {bookingError && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-[11px] leading-relaxed">
                    ⚠️ {bookingError}
                  </div>
                )}

                {availableDates.length > 0 ? (
                  <>
                    {/* Date Picker Days Row */}
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-white/40 block">Select Date</label>
                      <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-thin scrollbar-thumb-white/10">
                        {availableDates.map((dStr) => {
                          const dateObj = new Date(dStr + 'T00:00:00')
                          const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short' })
                          const dayNum = dateObj.toLocaleDateString('en-US', { day: 'numeric' })
                          
                          return (
                            <button
                              key={dStr}
                              type="button"
                              onClick={() => {
                                setSelectedDate(dStr)
                                if (groupedSlots[dStr]?.length > 0) {
                                  setSelectedSlotId(groupedSlots[dStr][0].id)
                                }
                              }}
                              className={`flex flex-col items-center justify-center p-2.5 rounded-xl text-center border transition-all cursor-pointer whitespace-nowrap min-w-16 ${
                                selectedDate === dStr 
                                  ? 'bg-amber-400/10 border-amber-400 text-amber-300' 
                                  : 'bg-white/[0.01] border-white/5 text-zinc-400 hover:text-white'
                              }`}
                            >
                              <span className="text-[10px] uppercase font-bold">{dayName}</span>
                              <span className="text-sm font-bold font-serif mt-0.5">{dayNum}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Time Slots Selector */}
                    <div className="space-y-2">
                      <label className="text-[10px] uppercase tracking-wider font-semibold text-white/40 block">Time Slot</label>
                      <div className="space-y-2 max-h-60 overflow-y-auto scrollbar-thin">
                        {(groupedSlots[selectedDate] || []).map((slot) => {
                          const start = new Date(slot.start_time)
                          const end = new Date(slot.end_time)
                          const startStr = start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                          const endStr = end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                          
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              onClick={() => setSelectedSlotId(slot.id)}
                              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all cursor-pointer ${
                                selectedSlotId === slot.id
                                  ? 'bg-amber-400/10 border-amber-400 text-amber-300'
                                  : 'bg-white/[0.01] border-white/5 text-zinc-400 hover:text-white'
                              }`}
                            >
                              <span className="text-xs font-bold font-serif">{startStr} - {endStr}</span>
                              <span className="text-[9px] uppercase tracking-wider text-zinc-500">
                                {slot.capacity - slot.booked_cnt} spots left
                              </span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Pricing & Booking CTA */}
                    <div className="space-y-4 pt-4 border-t border-white/5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-zinc-400 font-medium">Energy Exchange</span>
                        <span className="text-lg font-bold text-amber-300 font-serif">$100</span>
                      </div>

                      <button
                        type="submit"
                        disabled={bookingLoading}
                        className="w-full py-4 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer shadow-[0_0_20px_rgba(251,191,36,0.15)] flex items-center justify-center gap-2"
                      >
                        {bookingLoading ? (
                          <>
                            <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                            Aligning Cosmic Currents…
                          </>
                        ) : (
                          <>
                            <span>✨</span> Book Cosmic Session
                          </>
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 space-y-3">
                    <span className="text-3xl">📭</span>
                    <p className="text-xs text-white/50 leading-relaxed px-4">
                      This healer has no active availability slots scheduled in the cosmos right now. Please check back later.
                    </p>
                  </div>
                )}
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
