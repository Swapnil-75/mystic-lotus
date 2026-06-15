'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface BookingDetail {
  id: string
  status: string
  users: {
    name: string
    email: string
    pfp: string | null
  } | null
}

interface AvailabilitySlot {
  id: string
  tutor_id: string
  start_time: string
  end_time: string
  capacity: number
  booked_cnt: number
  created_at: string
  bookings?: BookingDetail[]
}

export default function HealerSessionsPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [tutorId, setTutorId] = useState<string | null>(null)
  const [slots, setSlots] = useState<AvailabilitySlot[]>([])
  
  // Form states
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('09:00')
  const [endTime, setEndTime] = useState('10:00')
  const [capacity, setCapacity] = useState(1)
  
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    async function loadSessionsPageData() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) {
          setLoading(false)
          return
        }

        // 1. Fetch tutor record to get tutor_id
        const { data: tutorRecord, error: tutorError } = await supabase
          .from('tutors')
          .select('id')
          .eq('user_id', session.user.id)
          .maybeSingle()

        if (tutorError || !tutorRecord) {
          console.error('Error fetching tutor record:', tutorError)
          setLoading(false)
          return
        }

        setTutorId(tutorRecord.id)

        // 2. Fetch current availability slots
        const { data: slotsData, error: slotsError } = await supabase
          .from('availability')
          .select(`
            id,
            tutor_id,
            start_time,
            end_time,
            capacity,
            booked_cnt,
            created_at,
            bookings (
              id,
              status,
              users!bookings_learner_id_fkey (
                name,
                email,
                pfp
              )
            )
          `)
          .eq('tutor_id', tutorRecord.id)
          .order('start_time', { ascending: true })

        if (!slotsError && slotsData) {
          setSlots(slotsData as unknown as AvailabilitySlot[])
        }
      } catch (err) {
        console.error('Unexpected error loading slots:', err)
      } finally {
        setLoading(false)
      }
    }

    loadSessionsPageData()
  }, [supabase])

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tutorId || !date || !startTime || !endTime) {
      setMessage({ type: 'error', text: 'Please fill in all slot fields.' })
      return
    }

    // Combine date and time strings
    const startStr = `${date}T${startTime}:00`
    const endStr = `${date}T${endTime}:00`

    const startDateTime = new Date(startStr)
    const endDateTime = new Date(endStr)

    if (startDateTime >= endDateTime) {
      setMessage({ type: 'error', text: 'End time must be after start time.' })
      return
    }

    if (startDateTime.getTime() < Date.now()) {
      setMessage({ type: 'error', text: 'Cannot add slot in the past.' })
      return
    }

    setSubmitting(true)
    setMessage(null)

    try {
      const { data, error } = await supabase
        .from('availability')
        .insert({
          tutor_id: tutorId,
          start_time: startDateTime.toISOString(),
          end_time: endDateTime.toISOString(),
          capacity: Number(capacity) || 1,
          booked_cnt: 0
        })
        .select()
        .single()

      if (error) throw error

      setSlots(prev => [...prev, data as AvailabilitySlot].sort((a, b) => 
        new Date(a.start_time).getTime() - new Date(b.start_time).getTime()
      ))
      setMessage({ type: 'success', text: 'Availability slot added successfully! ✨' })
      
      // Reset form
      setDate('')
      setStartTime('09:00')
      setEndTime('10:00')
      setCapacity(1)

      setTimeout(() => setMessage(null), 3000)
    } catch (err: any) {
      console.error('Error adding slot:', err)
      setMessage({ type: 'error', text: err.message || 'Failed to add availability slot.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteSlot = async (id: string) => {
    if (!confirm('Are you sure you want to delete this availability slot?')) return

    try {
      const { error } = await supabase
        .from('availability')
        .delete()
        .eq('id', id)

      if (error) throw error

      setSlots(prev => prev.filter(s => s.id !== id))
      setMessage({ type: 'success', text: 'Slot removed.' })
      setTimeout(() => setMessage(null), 3000)
    } catch (err: any) {
      console.error('Error deleting slot:', err)
      setMessage({ type: 'error', text: 'Failed to delete slot. It may have existing bookings.' })
    }
  }

  if (loading) {
    return (
      <div className="p-8 max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-white/5 rounded-xl" />
        <div className="h-4 w-64 bg-white/5 rounded-xl" />
        <div className="h-44 bg-white/5 rounded-2xl" />
        <div className="h-64 bg-white/5 rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 pb-16">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white" style={{ fontFamily: "'Georgia', serif" }}>
          Healing Sessions
        </h1>
        <p className="text-white/40 text-sm mt-1">Configure and manage your healing sessions, available time slots, and seeker capacities.</p>
      </div>

      {message && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
          message.type === 'success'
            ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
          <p className="text-sm font-medium">{message.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Form: Add Slot */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4 self-start">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-amber-300/80 mb-2">
            Create Available Slot
          </h3>
          
          <form onSubmit={handleAddSlot} className="space-y-4">
            <div>
              <label className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block">Date</label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-400/40 focus:bg-white/[0.05] transition-all text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block">Start Time</label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={e => setStartTime(e.target.value)}
                  className="w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-400/40 focus:bg-white/[0.05] transition-all text-sm"
                />
              </div>
              <div>
                <label className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block">End Time</label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={e => setEndTime(e.target.value)}
                  className="w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-400/40 focus:bg-white/[0.05] transition-all text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block">Capacity (Seekers)</label>
              <input
                type="number"
                min={1}
                required
                value={capacity}
                onChange={e => setCapacity(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-amber-400/40 focus:bg-white/[0.05] transition-all text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-black font-semibold rounded-xl transition-all text-sm cursor-pointer shadow-[0_0_15px_rgba(251,191,36,0.15)] flex items-center justify-center gap-2"
            >
              {submitting ? 'Creating Slot…' : '✨ Add Available Slot'}
            </button>
          </form>
        </div>

        {/* Right List: Slots */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <h3 className="font-semibold text-white tracking-tight" style={{ fontFamily: "'Georgia', serif" }}>
              Active Slots
            </h3>
            <span className="text-[10px] text-amber-400/60 uppercase tracking-widest font-semibold">
              {slots.length} Active Slots
            </span>
          </div>

          {slots.length > 0 ? (
            <div className="divide-y divide-white/5">
              {slots.map((slot) => {
                const start = new Date(slot.start_time)
                const end = new Date(slot.end_time)
                
                const isPast = start.getTime() < Date.now()
                const dateStr = start.toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })
                const timeStr = `${start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`

                return (
                  <div key={slot.id} className="py-4 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-white">{dateStr}</p>
                        {isPast && (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-white/5 text-white/40 px-2 py-0.5 rounded-full">
                            Past
                          </span>
                        )}
                        {slot.booked_cnt >= slot.capacity ? (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-red-500/10 text-red-400 px-2 py-0.5 rounded-full">
                            Fully Booked
                          </span>
                        ) : slot.booked_cnt > 0 ? (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full">
                            Partially Booked ({slot.booked_cnt}/{slot.capacity})
                          </span>
                        ) : (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full">
                            Free
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-white/40">{timeStr}</p>
                    </div>

                    <button
                      onClick={() => handleDeleteSlot(slot.id)}
                      className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 rounded-xl transition-all cursor-pointer border border-rose-500/20 text-xs"
                      title="Delete slot"
                    >
                      🗑️
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
              <span className="text-3xl">📭</span>
              <div>
                <p className="text-sm font-semibold text-white/80">No availability slots added yet</p>
                <p className="text-xs text-white/40 mt-1 max-w-xs">Define available dates and times in the editor panel to publish them to seekers.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
