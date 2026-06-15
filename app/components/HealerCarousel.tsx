'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Healer {
  id: string
  name: string
  username: string
  field: string
  rating: string
  reviews: number
  experience: number
  bio: string
  avatar: string | null
  videoUrl: string | null
  tags: string[]
}

interface HealerCarouselProps {
  initialHealers: Healer[]
}

export default function HealerCarousel({ initialHealers }: HealerCarouselProps) {
  const supabase = createClient()
  const [healers, setHealers] = useState<Healer[]>(initialHealers)
  const [loading, setLoading] = useState(false)
  const [syncStatus, setSyncStatus] = useState<string | null>(null)
  
  // State for the interactive cosmic journey modal window (State-Driven architecture)
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null)
  // Carousel slider state
  const [currentIndex, setCurrentIndex] = useState(0)
  const [visibleCards, setVisibleCards] = useState(3)

  // Ref to track the current active AbortController for client-side queries
  const abortControllerRef = useRef<AbortController | null>(null)

  // Helper to extract YouTube embed URLs if applicable
  const getEmbedUrl = (url: string | null) => {
    if (!url) return null
    
    // YouTube Regex Check
    const ytRegExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/
    const ytMatch = url.match(ytRegExp)
    if (ytMatch && ytMatch[2].length === 11) {
      return `https://www.youtube.com/embed/${ytMatch[2]}?autoplay=1`
    }
    
    // Vimeo Regex Check
    const vimeoRegExp = /vimeo\.com\/(?:video\/)?([0-9]+)/
    const vimeoMatch = url.match(vimeoRegExp)
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`
    }
    
    return null // Returns null for direct Cloudinary/raw video URLs so we can use HTML5 <video> tag
  }

  const [isPaused, setIsPaused] = useState(false)

  // Track viewport size to handle responsive slider columns
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setVisibleCards(1)
      else if (window.innerWidth < 1024) setVisibleCards(2)
      else setVisibleCards(3)
    }
    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const maxIndex = Math.max(0, healers.length - visibleCards)

  // Autoplay functionality
  useEffect(() => {
    if (maxIndex <= 0 || isPaused) return

    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev >= maxIndex ? 0 : prev + 1))
    }, 4000)

    return () => clearInterval(interval)
  }, [maxIndex, isPaused])

  const nextSlide = () => {
    setCurrentIndex(prev => (prev >= maxIndex ? 0 : prev + 1))
  }

  const prevSlide = () => {
    setCurrentIndex(prev => (prev <= 0 ? maxIndex : prev - 1))
  }

  // Client-side fetch with request abortion
  const syncWithCosmos = async () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      setSyncStatus('Harmonizing concurrent energies (Aborted duplicate)...')
    }

    const controller = new AbortController()
    abortControllerRef.current = controller
    
    setLoading(true)
    setSyncStatus('Reading celestial alignments...')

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
        .abortSignal(controller.signal)

      if (error) throw error

      if (data) {
        const dbFormatted = data.map((t: any) => {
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

        setHealers(dbFormatted)
        setSyncStatus('Cosmos aligned! Fresh vibrations loaded.')
        setCurrentIndex(0)
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Query aborted successfully.')
      } else {
        console.error('Failed to sync cosmic data:', err)
        setSyncStatus('Vibrational alignment interrupted.')
      }
    } finally {
      if (abortControllerRef.current === controller) {
        setLoading(false)
        abortControllerRef.current = null
        setTimeout(() => setSyncStatus(null), 3000)
      }
    }
  }

  // Cleanup abort controller on component unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  return (
    <div className="w-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
        <div className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-amber-400">Featured Guides</h2>
          <h3 className="text-3xl font-bold font-serif text-white">Meet Our Spiritual Masters</h3>
          <p className="text-zinc-400 text-sm max-w-xl">
            Each practitioner is fully vetted in ancient arts to guide you towards cosmic restoration.
          </p>
        </div>

        {/* Action Controls & Arrows */}
        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto shrink-0">
          {/* Cosmos Sync Button */}
          <button
            onClick={syncWithCosmos}
            disabled={loading}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-400/10 to-purple-400/5 hover:from-amber-400/20 hover:to-purple-400/10 disabled:opacity-50 text-amber-300 border border-amber-400/30 hover:border-amber-400/50 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all duration-300 cursor-pointer flex items-center gap-2 select-none shadow-[0_0_15px_rgba(251,191,36,0.05)]"
          >
            {loading ? (
              <span className="w-3.5 h-3.5 border-2 border-amber-300 border-t-transparent rounded-full animate-spin" />
            ) : (
              <span>✨</span>
            )}
            Sync with Cosmos
          </button>

          {/* Navigation Arrows */}
          <div className="flex items-center gap-2">
            <button
              onClick={prevSlide}
              className="w-11 h-11 rounded-xl bg-zinc-900 border border-white/5 flex items-center justify-center text-white hover:text-amber-300 hover:border-amber-400/20 active:scale-95 transition-all cursor-pointer select-none"
              aria-label="Previous Slide"
            >
              <svg className="w-4 h-4 fill-none stroke-current" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              onClick={nextSlide}
              className="w-11 h-11 rounded-xl bg-zinc-900 border border-white/5 flex items-center justify-center text-white hover:text-amber-300 hover:border-amber-400/20 active:scale-95 transition-all cursor-pointer select-none"
              aria-label="Next Slide"
            >
              <svg className="w-4 h-4 fill-none stroke-current" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Sync Status Banner */}
      {syncStatus && (
        <div className="mb-6 p-3 bg-amber-400/5 border border-amber-400/10 rounded-xl text-center">
          <p className="text-amber-300/80 text-xs font-serif italic tracking-wide animate-pulse">
            {syncStatus}
          </p>
        </div>
      )}

      {/* Carousel Body */}
      <div 
        className="relative"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        {/* Carousel Container */}
        <div className="overflow-hidden">
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${currentIndex * (100 / visibleCards)}%)` }}
          >
            {healers.map((healer) => (
              <div
                key={healer.id}
                className="w-full shrink-0 px-3"
                style={{ width: `${100 / visibleCards}%` }}
              >
                {/* Healer Card */}
                <div 
                  onClick={() => window.location.href = `/healers/${healer.id}`}
                  className="bg-zinc-950/40 border border-white/5 hover:border-amber-400/20 hover:bg-zinc-900/10 rounded-2xl p-6 transition-all duration-300 flex flex-col h-full group hover:shadow-[0_0_30px_rgba(251,191,36,0.06)] cursor-pointer"
                >
                  {/* Avatar & Header */}
                  <div className="flex items-center gap-4 mb-5">
                    {/* Interactive Avatar Container supporting Journey Video Preview */}
                    <div 
                      onClick={(e) => { e.stopPropagation(); healer.videoUrl && setSelectedVideo(healer.videoUrl); }}
                      className={`relative w-16 h-16 rounded-full overflow-hidden border border-amber-400/10 shrink-0 bg-gradient-to-tr from-purple-900/20 to-amber-500/20 flex items-center justify-center ${
                        healer.videoUrl ? 'cursor-pointer' : ''
                      }`}
                    >
                      {healer.avatar ? (
                        <img src={healer.avatar} alt={healer.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <span className="text-xl font-bold font-serif text-amber-300 select-none">
                          {healer.name.charAt(0)}
                        </span>
                      )}

                      {/* Interactive Video Play Overlay */}
                      {healer.videoUrl && (
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all duration-200">
                          <span className="text-xs text-amber-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)] animate-pulse">▶</span>
                        </div>
                      )}
                    </div>
                    
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-base font-bold text-white font-serif leading-tight">{healer.name}</h4>
                        {healer.videoUrl && (
                          <button
                            onClick={(e) => { e.stopPropagation(); setSelectedVideo(healer.videoUrl); }}
                            title="Watch journey video"
                            className="text-[10px] bg-amber-400/10 border border-amber-400/20 text-amber-300 px-1.5 py-0.5 rounded-md hover:bg-amber-400 hover:text-black transition-all cursor-pointer"
                          >
                            Journey Video 🎥
                          </button>
                        )}
                      </div>
                      <span className="text-[10px] text-amber-300/80 font-medium tracking-wide">
                        {healer.field}
                      </span>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-[10px] text-zinc-400 mb-4 bg-white/[0.02] border border-white/5 px-3 py-2 rounded-xl">
                    <span className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span key={i} className={i < Math.round(Number(healer.rating) || 5.0) ? "text-red-500" : "text-white/10"}>
                          ❤️
                        </span>
                      ))}
                    </span>
                    <span>•</span>
                    <span>{healer.reviews} reviews</span>
                    <span>•</span>
                    <span>{healer.experience}y exp</span>
                  </div>

                  {/* Bio */}
                  <p className="text-zinc-400 text-xs leading-relaxed mb-6 flex-1 italic">
                    "{healer.bio}"
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-6">
                    {healer.tags.map((tag: string, index: number) => (
                      <span
                        key={index}
                        className="bg-white/5 text-[9px] text-zinc-400 uppercase tracking-widest px-2.5 py-1 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Book Button */}
                  <a
                    href={`/healers/${healer.id}`}
                    className="w-full text-center py-3 border border-amber-400/20 text-amber-300 hover:bg-amber-400 hover:text-black font-semibold text-xs rounded-xl tracking-wider uppercase transition-all duration-300"
                  >
                    Enter Cosmic Realm
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Slider Dots */}
        {maxIndex > 0 && (
          <div className="flex items-center justify-center gap-2 mt-10">
            {Array.from({ length: maxIndex + 1 }).map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === index ? 'bg-amber-400 w-6' : 'bg-white/10 w-2 hover:bg-white/30'
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* State-Driven Modal Window (Solution for loaded-on-demand playback) */}
      {selectedVideo && (
        <div 
          onClick={() => setSelectedVideo(null)} // Close on background click
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 transition-all duration-300 animate-fadeIn"
        >
          <div 
            onClick={(e) => e.stopPropagation()} // Stop propagation to prevent immediate close
            className="w-full max-w-3xl relative bg-zinc-950/90 border border-white/10 rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(251,191,36,0.1)] p-2"
          >
            {/* Close Button */}
            <button
              onClick={() => setSelectedVideo(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 bg-zinc-900/80 hover:bg-amber-400 hover:text-black text-white/70 border border-white/10 hover:border-amber-400 rounded-full flex items-center justify-center text-sm font-semibold transition-all duration-200 cursor-pointer select-none"
              title="Close cosmic journey"
            >
              ✕
            </button>

            {/* Video Player Selection */}
            {getEmbedUrl(selectedVideo) ? (
              // Embedded Player (YouTube / Vimeo)
              <div className="relative aspect-video rounded-xl overflow-hidden">
                <iframe
                  src={getEmbedUrl(selectedVideo) || ''}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-none"
                />
              </div>
            ) : (
              // Hosted Direct HTML5 Video Player (Cloudinary / direct streams)
              <div className="relative aspect-video rounded-xl overflow-hidden bg-black flex items-center justify-center">
                <video
                  src={selectedVideo}
                  controls
                  autoPlay
                  preload="auto"
                  className="w-full h-full"
                />
              </div>
            )}
            
            {/* Modal Footer Label */}
            <div className="px-4 py-3 bg-zinc-950/40 text-center border-t border-white/5">
              <span className="text-[10px] text-white/30 uppercase tracking-widest font-serif block">
                ✨ Absorbing Cosmic alignment journey energy ✨
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
