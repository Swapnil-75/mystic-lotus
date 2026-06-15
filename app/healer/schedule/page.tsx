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

export default function HealerSchedulePage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [slots, setSlots] = useState<AvailabilitySlot[]>([])

  useEffect(() => {
    async function loadScheduleData() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) {
          setLoading(false)
          return
        }

        // Fetch tutor record
        const { data: tutorRecord, error: tutorError } = await supabase
          .from('tutors')
          .select('id')
          .eq('user_id', session.user.id)
          .maybeSingle()

        if (tutorError || !tutorRecord) {
          console.error('Error fetching tutor:', tutorError)
          setLoading(false)
          return
        }

        // Fetch all slots (future and past) with bookings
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
        console.error('Unexpected error loading schedule:', err)
      } finally {
        setLoading(false)
      }
    }

    loadScheduleData()
  }, [supabase])

  // Group slots by date key (YYYY-MM-DD)
  const groupedSlotsByDate: { [key: string]: AvailabilitySlot[] } = {}
  slots.forEach(slot => {
    const dateKey = slot.start_time.split('T')[0]
    if (!groupedSlotsByDate[dateKey]) groupedSlotsByDate[dateKey] = []
    groupedSlotsByDate[dateKey].push(slot)
  })

  // Sort dates
  const sortedDates = Object.keys(groupedSlotsByDate).sort()

  if (loading) {
    return (
      <div className="p-8 max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-white/5 rounded-xl" />
        <div className="h-4 w-64 bg-white/5 rounded-xl" />
        <div className="h-96 bg-white/5 rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 pb-16">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white" style={{ fontFamily: "'Georgia', serif" }}>
          Spiritual Calendar
        </h1>
        <p className="text-white/40 text-sm mt-1">
          A visual map of all your scheduled alignments, available windows, and booked cosmic events.
        </p>
      </div>

      {/* Calendar Timeline Dashboard */}
      {sortedDates.length > 0 ? (
        <div className="space-y-8">
          {sortedDates.map((dateStr) => {
            const dateObj = new Date(dateStr + 'T00:00:00')
            const dateTitle = dateObj.toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric'
            })
            const daySlots = groupedSlotsByDate[dateStr]

            return (
              <div key={dateStr} className="bg-white/[0.01] border border-white/5 rounded-2xl overflow-hidden shadow-sm">
                {/* Date Header Strip */}
                <div className="bg-white/[0.02] px-6 py-4 border-b border-white/5 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-amber-300 font-serif flex items-center gap-2">
                    <span>📅</span> {dateTitle}
                  </h3>
                  <span className="text-[10px] text-white/30 uppercase tracking-widest font-mono">
                    {daySlots.length} Events/Slots
                  </span>
                </div>

                {/* Day Slots Timeline */}
                <div className="divide-y divide-white/[0.03] p-6 space-y-4 divide-y-0">
                  {daySlots.map((slot) => {
                    const start = new Date(slot.start_time)
                    const end = new Date(slot.end_time)
                    const timeStr = `${start.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - ${end.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`
                    const isPast = start.getTime() < Date.now()

                    return (
                      <div key={slot.id} className="flex flex-col md:flex-row md:items-start gap-4 p-4 rounded-xl border border-white/5 bg-white/[0.01] hover:border-white/10 transition-all">
                        {/* Time Column */}
                        <div className="w-full md:w-48 shrink-0 space-y-1">
                          <p className="text-xs font-bold text-white tracking-wide font-mono uppercase">{timeStr}</p>
                          <div className="flex items-center gap-1.5">
                            {isPast ? (
                              <span className="text-[9px] uppercase tracking-wider font-bold bg-white/5 text-white/30 px-2 py-0.5 rounded-full">
                                Past Event
                              </span>
                            ) : slot.booked_cnt >= slot.capacity ? (
                              <span className="text-[9px] uppercase tracking-wider font-bold bg-purple-500/10 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/20">
                                Fully Booked
                              </span>
                            ) : slot.booked_cnt > 0 ? (
                              <span className="text-[9px] uppercase tracking-wider font-bold bg-amber-500/10 text-amber-300 px-2 py-0.5 rounded-full border border-amber-400/20">
                                Booked ({slot.booked_cnt}/{slot.capacity})
                              </span>
                            ) : (
                              <span className="text-[9px] uppercase tracking-wider font-bold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20 animate-pulse">
                                Available Slot
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Event Details / Booking Column */}
                        <div className="flex-1 min-w-0">
                          {slot.bookings && slot.bookings.length > 0 ? (
                            <div className="space-y-3">
                              <p className="text-[10px] uppercase font-bold text-purple-400 tracking-wider">Scheduled Sessions:</p>
                              <div className="space-y-2">
                                {slot.bookings.map((booking) => (
                                  <div key={booking.id} className="flex items-center gap-3 bg-white/[0.02] border border-white/5 p-3 rounded-xl hover:bg-white/[0.04] transition-all">
                                    <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                                      {booking.users?.pfp ? (
                                        <img src={booking.users.pfp} alt={booking.users.name} className="w-full h-full object-cover" />
                                      ) : (
                                        <span className="text-xs font-bold text-amber-300">
                                          {booking.users?.name?.charAt(0) || 'S'}
                                        </span>
                                      )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-semibold text-white">{booking.users?.name || 'Seeker'}</p>
                                      <p className="text-[10px] text-white/40 truncate">{booking.users?.email}</p>
                                    </div>
                                    <div className="text-right shrink-0">
                                      <span className="inline-block text-[9px] uppercase tracking-wider font-bold bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full">
                                        {booking.status}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <div className="py-4 text-center md:text-left">
                              <p className="text-xs text-white/30 italic">🕊️ No seekers have scheduled a session in this time slot yet.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="border border-dashed border-white/10 rounded-2xl p-20 text-center space-y-4 max-w-lg mx-auto bg-white/[0.01]">
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-2xl mx-auto">
            📅
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">Your Calendar is Empty</h3>
            <p className="text-xs text-white/40 mt-1 max-w-xs mx-auto">
              You haven't defined any available session slots yet. Open slots in your Sessions tab to show events on your schedule calendar.
            </p>
          </div>
          <a
            href="/healer/sessions"
            className="inline-block px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-black text-xs font-semibold uppercase tracking-wider rounded-xl transition-all shadow-[0_0_15px_rgba(251,191,36,0.15)]"
          >
            Create Available Slots
          </a>
        </div>
      )}
    </div>
  )
}
