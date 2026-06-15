import { createClient } from '@/lib/supabase/sever'
import HealerCarousel from './components/HealerCarousel'
import { redirect } from 'next/navigation'

export default async function Home() {
  const supabase = await createClient()
  let dbFormatted: any[] = []
  let user: any = null
  let userRole: string | null = null

  try {
    const { data: { user: authUser } } = await supabase.auth.getUser()
    if (authUser) {
      user = authUser
      const { data: profile } = await supabase
        .from('users')
        .select('role')
        .eq('user_id', authUser.id)
        .single()
      userRole = profile?.role || null
    }
  } catch (err) {
    console.error('Failed to load user session:', err)
  }

  async function signOutAction() {
    'use server'
    const supabaseClient = await createClient()
    await supabaseClient.auth.signOut()
    redirect('/')
  }

  try {
    const { data, error } = await supabase
      .from('tutors')
      .select(`
        id,
        user_id,
        field,
        experience,
        bio,
        image_url,
        video_url,
        users (
          name,
          pfp,
          username
        ),
        reviews (
          rating
        )
      `)

    if (!error && data) {
      dbFormatted = data.map((t: any) => {
        const reviewsArray = t.reviews || []
        const reviewsCount = reviewsArray.length
        const avgRating = reviewsCount > 0
          ? (reviewsArray.reduce((sum: number, r: any) => sum + Number(r.rating || 0), 0) / reviewsCount).toFixed(1)
          : '0.0'

        return {
          id: t.user_id,
          name: t.users?.name || 'Mystical Healer',
          username: t.users?.username || 'healer',
          field: t.field || 'Energy Practitioner',
          rating: avgRating,
          reviews: reviewsCount,
          experience: t.experience || 0,
          bio: t.bio || 'Spiritual guide helping you align your inner cosmic energy.',
          avatar: t.users?.pfp || t.image_url || null,
          videoUrl: t.video_url || null,
          tags: t.field ? [t.field.split(',')[0], 'Verified'] : ['Healing', 'Verified']
        }
      })
    }
  } catch (err) {
    console.error('Failed to load healers server-side, falling back:', err)
  }

  const mergedHealers = dbFormatted

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col selection:bg-amber-400 selection:text-black overflow-x-hidden font-sans">

      {/* Decorative Aura Backgrounds */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-gradient-to-tr from-purple-900/10 to-amber-500/5 rounded-full blur-[120px] pointer-events-none -z-10" />
      <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-gradient-to-br from-emerald-950/10 to-amber-500/5 rounded-full blur-[100px] pointer-events-none -z-10" />

      {/* Floating Header */}
      <header className="w-full max-w-7xl mx-auto px-4 pt-6">
        <div className="flex items-center justify-between bg-zinc-950/40 border border-white/5 rounded-2xl px-6 py-4 backdrop-blur-lg shadow-2xl">
          {/* Logo */}
          <a href="#" className="flex items-center gap-2.5 group">
            <svg className="w-6 h-6 text-amber-300 fill-current group-hover:rotate-12 transition-transform duration-300" viewBox="0 0 24 24">
              <path d="M12 2C11.5 5 9 8.5 6 10c2.5 1.5 5 1 6 4 1-3 3.5-2.5 6-4-3-1.5-5.5-5-6-8zm0 13c-1.5 2-4 2.5-6 2.5 3 1.5 6 0 6 3.5 0-3.5 3-2 6-3.5-2 0-4.5-.5-6-2.5z" />
            </svg>
            <span className="text-xl font-bold tracking-tight text-white font-serif">Mystic Lotus</span>
          </a>

          {/* Navigation links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <a href="#disciplines" className="hover:text-amber-300 transition-colors">Specializations</a>
            <a href="#featured" className="hover:text-amber-300 transition-colors">Featured Healers</a>
            <a href="#how-it-works" className="hover:text-amber-300 transition-colors">Our Method</a>
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            {user ? (
              <>
                <span className="text-xs text-zinc-400 font-medium hidden lg:inline-block">
                  Hello, {user.user_metadata?.name || user.email}
                </span>
                <span className="w-px h-4 bg-white/10 hidden lg:inline-block mx-1" />
                <a
                  href={userRole === 'healer' ? "/healer/profile" : "/seekers/dashboard"}
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-amber-300 px-4 py-2 border border-white/5 hover:border-amber-400/20 rounded-xl transition-all"
                >
                  Dashboard
                </a>
                <form action={signOutAction} className="inline">
                  <button
                    type="submit"
                    className="text-xs font-semibold uppercase tracking-wider bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-4 py-2 rounded-xl transition-all border border-white/10"
                  >
                    Sign Out
                  </button>
                </form>
              </>
            ) : (
              <>
                <a
                  href="/auth/login"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-amber-300 px-2 py-2 transition-all"
                >
                  Log In
                </a>
                <a
                  href="/auth/signup"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-amber-300 px-2 py-2 transition-all mr-2"
                >
                  Sign Up
                </a>
                <span className="w-px h-4 bg-white/10 hidden sm:inline-block mr-2" />
                <a
                  href="/healer/dashboard"
                  className="text-xs font-semibold uppercase tracking-wider text-zinc-300 hover:text-amber-300 px-4 py-2 border border-white/5 hover:border-amber-400/20 rounded-xl transition-all"
                >
                  Healer Portal
                </a>
                <a
                  href="/seekers/dashboard"
                  className="text-xs font-semibold uppercase tracking-wider bg-amber-400 hover:bg-amber-300 text-black px-4 py-2.5 rounded-xl font-bold transition-all shadow-[0_0_15px_rgba(251,191,36,0.15)]"
                >
                  Seeker App
                </a>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative w-full max-w-7xl mx-auto px-4 py-20 md:py-32 flex flex-col items-center text-center">
        {/* Mystic Tag */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-semibold bg-amber-400/5 text-amber-300 border border-amber-400/10 uppercase tracking-widest mb-6">
          ✨ Portal to Spiritual Rejuvenation
        </div>

        {/* Hero Title */}
        <h1
          className="text-4xl md:text-7xl font-bold tracking-tight text-white max-w-4xl leading-[1.1] mb-6"
          style={{ fontFamily: "'Georgia', serif" }}
        >
          Connect with the World’s Leading <span className="bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text text-transparent">Spiritual Healers</span>
        </h1>

        {/* Hero Description */}
        <p className="text-zinc-400 text-base md:text-lg max-w-2xl leading-relaxed mb-10">
          A sacred sanctuary for energy alignment, tarot revelations, botanical alchemy, and celestial guidance. Step through the veil to align your mind, body, and spirit.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <a
            href="#featured"
            className="w-full sm:w-auto px-8 py-4 bg-amber-400 hover:bg-amber-300 text-black font-bold rounded-xl transition-all shadow-[0_0_25px_rgba(251,191,36,0.2)] text-sm uppercase tracking-wider cursor-pointer"
          >
            Begin Your Alignment →
          </a>
          <a
            href="#disciplines"
            className="w-full sm:w-auto px-8 py-4 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl border border-white/5 hover:border-white/10 transition-all text-sm uppercase tracking-wider cursor-pointer"
          >
            Explore Disciplines
          </a>
        </div>
      </section>

      {/* Featured Healers Carousel Section */}
      <section id="featured" className="w-full max-w-7xl mx-auto px-4 py-20 border-t border-white/5 overflow-hidden">
        <HealerCarousel initialHealers={mergedHealers} />
      </section>

      {/* Grid: Mystical Disciplines */}
      <section id="disciplines" className="w-full max-w-7xl mx-auto px-4 py-16 border-t border-white/5">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-400">Our Disciplines</h2>
          <h3 className="text-3xl font-bold font-serif text-white">Unlock Celestial Knowledge</h3>
          <p className="text-zinc-400 text-sm">Select the ancient specialty that resonates with your spirit's current call.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1 */}
          <div className="bg-zinc-950/30 border border-white/5 hover:border-amber-400/20 hover:bg-zinc-900/10 p-8 rounded-2xl transition-all duration-300 group hover:translate-y-[-4px] hover:shadow-[0_0_20px_rgba(251,191,36,0.03)]">
            <span className="text-3xl mb-4 block group-hover:scale-110 transition-transform duration-300">🌌</span>
            <h4 className="text-lg font-bold text-white mb-2 font-serif">Astrology & Cosmos</h4>
            <p className="text-zinc-400 text-xs leading-relaxed">Map your natal placements, celestial aspects, and current solar alignments to decode cosmic energetic paths.</p>
          </div>
          {/* Card 2 */}
          <div className="bg-zinc-950/30 border border-white/5 hover:border-amber-400/20 hover:bg-zinc-900/10 p-8 rounded-2xl transition-all duration-300 group hover:translate-y-[-4px] hover:shadow-[0_0_20px_rgba(251,191,36,0.03)]">
            <span className="text-3xl mb-4 block group-hover:scale-110 transition-transform duration-300">🔮</span>
            <h4 className="text-lg font-bold text-white mb-2 font-serif">Tarot & Divination</h4>
            <p className="text-zinc-400 text-xs leading-relaxed">Peer beyond the material veil. Receive clear vibrational guidance through intuitive card spreads and ancestral insight.</p>
          </div>
          {/* Card 3 */}
          <div className="bg-zinc-950/30 border border-white/5 hover:border-amber-400/20 hover:bg-zinc-900/10 p-8 rounded-2xl transition-all duration-300 group hover:translate-y-[-4px] hover:shadow-[0_0_20px_rgba(251,191,36,0.03)]">
            <span className="text-3xl mb-4 block group-hover:scale-110 transition-transform duration-300">✨</span>
            <h4 className="text-lg font-bold text-white mb-2 font-serif">Reiki & Prana Flow</h4>
            <p className="text-zinc-400 text-xs leading-relaxed">Direct the universal life-force energy. Unclog congested meridians and restore pure flow into your physical vessel.</p>
          </div>
          {/* Card 4 */}
          <div className="bg-zinc-950/30 border border-white/5 hover:border-amber-400/20 hover:bg-zinc-900/10 p-8 rounded-2xl transition-all duration-300 group hover:translate-y-[-4px] hover:shadow-[0_0_20px_rgba(251,191,36,0.03)]">
            <span className="text-3xl mb-4 block group-hover:scale-110 transition-transform duration-300">🔔</span>
            <h4 className="text-lg font-bold text-white mb-2 font-serif">Tibetan Sound Therapy</h4>
            <p className="text-zinc-400 text-xs leading-relaxed">Submerge under therapeutic sound waves. Release deeply hidden tensions utilizing singing bowl harmonics.</p>
          </div>
          {/* Card 5 */}
          <div className="bg-zinc-950/30 border border-white/5 hover:border-amber-400/20 hover:bg-zinc-900/10 p-8 rounded-2xl transition-all duration-300 group hover:translate-y-[-4px] hover:shadow-[0_0_20px_rgba(251,191,36,0.03)]">
            <span className="text-3xl mb-4 block group-hover:scale-110 transition-transform duration-300">🌿</span>
            <h4 className="text-lg font-bold text-white mb-2 font-serif">Botanical Alchemies</h4>
            <p className="text-zinc-400 text-xs leading-relaxed">Reconnect to the grounding elements of Gaia. Discover customized botanical extracts, teas, and plant rituals.</p>
          </div>
          {/* Card 6 */}
          <div className="bg-zinc-950/30 border border-white/5 hover:border-amber-400/20 hover:bg-zinc-900/10 p-8 rounded-2xl transition-all duration-300 group hover:translate-y-[-4px] hover:shadow-[0_0_20px_rgba(251,191,36,0.03)]">
            <span className="text-3xl mb-4 block group-hover:scale-110 transition-transform duration-300">🪶</span>
            <h4 className="text-lg font-bold text-white mb-2 font-serif">Ancestral Breathwork</h4>
            <p className="text-zinc-400 text-xs leading-relaxed">Inhale the vital spirit force, exhale heavy attachments. Tap into pranic breath methodologies for supreme release.</p>
          </div>
        </div>
      </section>

      {/* Section: How It Works */}
      <section id="how-it-works" className="w-full max-w-7xl mx-auto px-4 py-20 border-t border-white/5">
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-400">Our Method</h2>
          <h3 className="text-3xl font-bold font-serif text-white">How Your Spirit Aligns</h3>
          <p className="text-zinc-400 text-sm">Follow three gentle transitions towards emotional and energetic alignment.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 relative">

          {/* Step 1 */}
          <div className="flex flex-col items-center text-center space-y-4 group">
            <div className="w-16 h-16 rounded-2xl bg-zinc-950/60 border border-white/5 flex items-center justify-center text-xl text-amber-300 font-bold group-hover:border-amber-400/30 transition-colors shadow-lg">
              I
            </div>
            <h4 className="text-lg font-bold font-serif text-white">Discover Your Guide</h4>
            <p className="text-zinc-400 text-xs leading-relaxed max-w-xs">
              Search vetted spiritual guides filtering by specialization, cosmic resonance, and personal vibration.
            </p>
          </div>

          {/* Step 2 */}
          <div className="flex flex-col items-center text-center space-y-4 group">
            <div className="w-16 h-16 rounded-2xl bg-zinc-950/60 border border-white/5 flex items-center justify-center text-xl text-amber-300 font-bold group-hover:border-amber-400/30 transition-colors shadow-lg">
              II
            </div>
            <h4 className="text-lg font-bold font-serif text-white">Select Your Session</h4>
            <p className="text-zinc-400 text-xs leading-relaxed max-w-xs">
              Securely schedule energy alignments, tarot card configurations, or crystal readings through our virtual sanctuary.
            </p>
          </div>

          {/* Step 3 */}
          <div className="flex flex-col items-center text-center space-y-4 group">
            <div className="w-16 h-16 rounded-2xl bg-zinc-950/60 border border-white/5 flex items-center justify-center text-xl text-amber-300 font-bold group-hover:border-amber-400/30 transition-colors shadow-lg">
              III
            </div>
            <h4 className="text-lg font-bold font-serif text-white">Align and Rejuvenate</h4>
            <p className="text-zinc-400 text-xs leading-relaxed max-w-xs">
              Participate in live audio, video, or chat energy transitions to restore spiritual balance and cosmic harmony.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full max-w-7xl mx-auto px-4 py-12 mt-auto border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6 text-zinc-500 text-xs">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-amber-300/40 fill-current" viewBox="0 0 24 24">
            <path d="M12 2C11.5 5 9 8.5 6 10c2.5 1.5 5 1 6 4 1-3 3.5-2.5 6-4-3-1.5-5.5-5-6-8zm0 13c-1.5 2-4 2.5-6 2.5 3 1.5 6 0 6 3.5 0-3.5 3-2 6-3.5-2 0-4.5-.5-6-2.5z" />
          </svg>
          <span className="text-white/60 font-serif font-bold">Mystic Lotus</span>
          <span>© 2026. All celestial alignments reserved.</span>
        </div>
        <div className="flex items-center gap-6">
          <a href="#" className="hover:text-amber-300 transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-amber-300 transition-colors">Terms of Alignment</a>
          <a href="#" className="hover:text-amber-300 transition-colors">Contact Realm</a>
        </div>
      </footer>
    </div>
  )
}
