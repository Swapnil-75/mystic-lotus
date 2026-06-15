'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import BufferingIndicator from '../components/BufferingIndicator'

interface UserProfile {
  name: string
  role: string
  username: string
  pfp?: string | null
}

export default function SeekerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()
  
  const [loading, setLoading] = useState(true)
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null)

  useEffect(() => {
    async function checkAuth() {
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()
        
        if (sessionError || !session) {
          router.replace('/auth/login')
          return
        }

        // Fetch user role
        const { data: profile, error: profileError } = await supabase
          .from('users')
          .select('name, role, username, pfp')
          .eq('user_id', session.user.id)
          .single()

        if (profileError || !profile) {
          console.error('Error fetching user profile:', profileError)
          router.replace('/')
          return
        }

        if (profile.role !== 'seeker') {
          // If the user is a healer, send them to healer portal
          router.replace('/healer/profile')
          return
        }

        setUserProfile(profile)
        setLoading(false)
      } catch (err) {
        console.error('Auth verification error:', err)
        router.replace('/auth/login')
      }
    }

    checkAuth()
  }, [router, supabase])

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  if (loading) {
    return <BufferingIndicator fullscreen message="Entering Portal…" />
  }

  const navItems = [
    { name: 'Dashboard', href: '/seekers/dashboard', icon: '📊' },
    { name: 'Profile', href: '/seekers/profile', icon: '👤' },
    { name: 'Bookings', href: '/seekers/bookings', icon: '📅' },
    { name: 'Favorites', href: '/seekers/favorites', icon: '✨' },
  ]

  return (
    <div className="min-h-screen bg-zinc-950 flex text-white relative">
      {/* Background glow effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-40 left-1/4 w-[600px] h-[600px] rounded-full bg-amber-500/5 blur-[120px]" />
        <div className="absolute -bottom-40 right-1/4 w-[500px] h-[500px] rounded-full bg-emerald-500/5 blur-[100px]" />
      </div>

      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-white/5 bg-white/[0.01] backdrop-blur-xl flex flex-col justify-between shrink-0 relative z-10">
        <div>
          {/* Brand Header */}
          <div className="p-6 border-b border-white/5 flex items-center gap-3">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center">
                <span className="text-lg">🪷</span>
              </div>
              <div>
                <span className="text-sm font-semibold tracking-wide text-white block" style={{ fontFamily: "'Georgia', serif" }}>
                  Mystic Lotus
                </span>
                <span className="text-[10px] text-amber-400/60 uppercase tracking-widest font-medium">Seeker Portal</span>
              </div>
            </Link>
          </div>

          {/* User Preview */}
          <div className="p-6 flex items-center gap-3 bg-white/[0.01] border-b border-white/5">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-500/20 to-emerald-500/20 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
              {userProfile?.pfp ? (
                <img src={userProfile.pfp} alt={userProfile.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-sm font-semibold text-amber-300">
                  {userProfile?.name?.charAt(0) || 'S'}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/90 truncate">{userProfile?.name}</p>
              <p className="text-xs text-white/40 truncate">@{userProfile?.username}</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {navItems.map(item => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group relative ${
                    isActive
                      ? 'bg-amber-400/10 text-amber-300 border border-amber-400/20'
                      : 'text-white/50 hover:text-white/90 hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <span className={`text-base transition-transform group-hover:scale-110 ${isActive ? 'opacity-100' : 'opacity-60 group-hover:opacity-100'}`}>
                    {item.icon}
                  </span>
                  <span>{item.name}</span>
                  {isActive && (
                    <span className="absolute right-3 w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        {/* Sidebar Footer / Sign Out */}
        <div className="p-4 border-t border-white/5">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400/70 hover:text-red-400 hover:bg-red-500/5 transition-all border border-transparent"
          >
            <span>🚪</span>
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto relative z-10">
        {children}
      </main>
    </div>
  )
}
