'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface Booking {
  id: string
  status: string
  final_amount: number
  created_at: string
  sessions: {
    title: string
    duration: number
  } | null
  availability: {
    start_time: string
    end_time: string
  } | null
  users: {
    name: string
    email: string
    pfp: string | null
  } | null
}

export default function HealerDashboardPage() {
  const supabase = createClient()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState([
    { title: 'Total Revenue', value: '$0.00', change: '+0% this month', icon: '💰', color: 'text-emerald-400 bg-emerald-500/10' },
    { title: 'Total Bookings', value: '0', change: '0 active sessions', icon: '📅', color: 'text-amber-400 bg-amber-500/10' },
    { title: 'Active Sessions', value: '0', change: 'Healing methods', icon: '✨', color: 'text-purple-400 bg-purple-500/10' },
    { title: 'Average Rating', value: '5.0', change: '0 reviews', icon: '❤️', color: 'text-red-400 bg-red-500/10' },
  ])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [activeDiscountsCount, setActiveDiscountsCount] = useState(0)

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session) {
          setLoading(false)
          return
        }

        // 1. Fetch user profile
        const { data: userProfile } = await supabase
          .from('users')
          .select('name, email')
          .eq('user_id', session.user.id)
          .single()
        
        if (userProfile) {
          setName(userProfile.name)
          setEmail(userProfile.email)
        }

        // 2. Fetch healer/tutor record to get tutor_id
        const { data: tutorRecord } = await supabase
          .from('tutors')
          .select('id, rating, total_reviews')
          .eq('user_id', session.user.id)
          .single()

        if (tutorRecord) {
          const tutorId = tutorRecord.id

          // 3. Fetch bookings
          const { data: bookingsData } = await supabase
            .from('bookings')
            .select(`
              id,
              status,
              final_amount,
              created_at,
              sessions (
                title,
                duration
              ),
              availability (
                start_time,
                end_time
              ),
              users!bookings_learner_id_fkey (
                name,
                email,
                pfp
              )
            `)
            .eq('tutor_id', tutorId)
            .order('created_at', { ascending: false })

          const fetchedBookings = (bookingsData || []) as unknown as Booking[]
          setBookings(fetchedBookings)

          // 4. Fetch active sessions count
          const { count: sessionsCount } = await supabase
            .from('sessions')
            .select('*', { count: 'exact', head: true })
            .eq('tutor_id', tutorId)

          // 5. Fetch active discounts count
          const nowStr = new Date().toISOString()
          const { count: discountsCount } = await supabase
            .from('tutor_discounts')
            .select('*', { count: 'exact', head: true })
            .eq('tutor_id', tutorId)
            .eq('is_active', true)
            .gt('valid_until', nowStr)

          setActiveDiscountsCount(discountsCount || 0)

          // 6. Fetch actual reviews strictly from the database
          const { data: reviewsData } = await supabase
            .from('reviews')
            .select('rating')
            .eq('tutor_id', tutorId)

          const reviewsList = reviewsData || []
          const reviewsCount = reviewsList.length
          const avgRating = reviewsCount > 0 
            ? (reviewsList.reduce((sum: number, r: any) => sum + Number(r.rating || 0), 0) / reviewsCount).toFixed(1)
            : '0.0'

          // 7. Compute statistics
          const totalRevenue = fetchedBookings
            .filter(b => b.status === 'completed' || b.status === 'paid' || b.status === 'confirmed')
            .reduce((sum, b) => sum + Number(b.final_amount || 0), 0)

          const totalBookingsCount = fetchedBookings.length
          const activeBookingsCount = fetchedBookings.filter(b => b.status === 'confirmed' || b.status === 'paid').length

          setStats([
            { 
              title: 'Total Revenue', 
              value: `$${totalRevenue.toFixed(2)}`, 
              change: 'Vetted energy exchange', 
              icon: '💰', 
              color: 'text-emerald-400 bg-emerald-500/10' 
            },
            { 
              title: 'Total Bookings', 
              value: String(totalBookingsCount), 
              change: `${activeBookingsCount} active sessions`, 
              icon: '📅', 
              color: 'text-amber-400 bg-amber-500/10' 
            },
            { 
              title: 'Active Offerings', 
              value: String(sessionsCount || 0), 
              change: 'Healing methods live', 
              icon: '✨', 
              color: 'text-purple-400 bg-purple-500/10' 
            },
            { 
              title: 'Average Rating', 
              value: avgRating, 
              change: `${reviewsCount} seeker reviews`, 
              icon: '❤️', 
              color: 'text-red-400 bg-red-500/10' 
            },
          ])
        }
      } catch (err) {
        console.error('Error loading dashboard data:', err)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
  }, [supabase])

  if (loading) {
    return (
      <div className="p-8 space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-white/5 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-28 bg-white/5 rounded-2xl" />)}
        </div>
      </div>
    )
  }

  const upcomingBookings = bookings.filter(b => {
    if (!b.availability?.start_time) return false
    return new Date(b.availability.start_time).getTime() > Date.now() && b.status !== 'cancelled'
  })

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 pb-16">
      {/* Welcome Header */}
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white" style={{ fontFamily: "'Georgia', serif" }}>
          Welcome back, {name.split(' ')[0] || 'Healer'}
        </h1>
        <p className="text-white/40 text-sm mt-1">Here is the celestial status of your healing space today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map(stat => (
          <div key={stat.title} className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 relative overflow-hidden group hover:border-white/10 transition-all">
            <div className="flex items-center justify-between mb-4">
              <span className="text-white/40 text-xs font-semibold uppercase tracking-wider">{stat.title}</span>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${stat.color}`}>
                {stat.icon}
              </div>
            </div>
            <p className="text-2xl font-bold text-white tracking-tight">{stat.value}</p>
            <p className="text-[10px] text-white/30 mt-1 font-medium">{stat.change}</p>
          </div>
        ))}
      </div>

      {/* Main dashboard columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Bookings List */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <h3 className="font-semibold text-white tracking-tight" style={{ fontFamily: "'Georgia', serif" }}>
              Upcoming Schedule & Bookings
            </h3>
            <span className="text-[10px] text-amber-400/60 uppercase tracking-widest font-semibold">Live Slots</span>
          </div>

          {upcomingBookings.length > 0 ? (
            <div className="divide-y divide-white/5">
              {upcomingBookings.map((booking) => {
                const startTime = booking.availability?.start_time
                  ? new Date(booking.availability.start_time).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : 'Undetermined date'

                return (
                  <div key={booking.id} className="py-4 flex items-center justify-between gap-4 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                        {booking.users?.pfp ? (
                          <img src={booking.users.pfp} alt={booking.users.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-xs font-bold text-amber-300">
                            {booking.users?.name?.charAt(0) || 'S'}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{booking.users?.name || 'Seeker'}</p>
                        <p className="text-xs text-white/40 truncate">{booking.sessions?.title || 'Healing Alignment'}</p>
                      </div>
                    </div>
                    
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold text-amber-300">{startTime}</p>
                      <span className={`inline-block text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full mt-1 ${
                        booking.status === 'completed' || booking.status === 'paid' || booking.status === 'confirmed'
                          ? 'bg-emerald-500/10 text-emerald-400'
                          : 'bg-amber-500/10 text-amber-400'
                      }`}>
                        {booking.status}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-lg">
                🔮
              </div>
              <div>
                <p className="text-sm font-semibold text-white/80">No active bookings yet</p>
                <p className="text-xs text-white/40 mt-1 max-w-xs">Once seekers schedule sessions with you, they will align in this workspace view.</p>
              </div>
              <Link href="/healer/schedule" className="px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-white transition-all">
                Manage Live Slots →
              </Link>
            </div>
          )}
        </div>

        {/* Right Column - Overview Profile Panel */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <h3 className="font-semibold text-white tracking-tight" style={{ fontFamily: "'Georgia', serif" }}>
              Portal Status
            </h3>
            <span className="text-[10px] text-emerald-400/60 uppercase tracking-widest font-semibold">Active</span>
          </div>

          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-white/40">Profile Status:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Visible
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/40">Registered Email:</span>
              <span className="text-white/80 font-medium truncate max-w-[150px]">{email || 'Verified'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-white/40">Active Discounts:</span>
              <span className="text-white/80 font-medium">{activeDiscountsCount} active</span>
            </div>
            
            <div className="pt-4 border-t border-white/5">
              <p className="text-xs text-white/30 leading-relaxed">
                Tip: Keep your healer portfolio, bio, and availability slots updated to attract matching seekers from the mystic list!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

