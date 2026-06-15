'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Discount {
  id: string
  code: string
  discount_percent: number
  discount_amount: number | null
  max_usage: number
  used_count: number
  valid_until: string
  created_at: string
  tutor_id: string
}

export default function HealerDiscountsPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [tutorId, setTutorId] = useState<string | null>(null)
  const [discounts, setDiscounts] = useState<Discount[]>([])

  // Form states
  const [code, setCode] = useState('')
  const [discountPercent, setDiscountPercent] = useState(20)
  const [maxUsage, setMaxUsage] = useState(50)
  const [validUntil, setValidUntil] = useState('')
  
  const [submitting, setSubmitting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    async function loadDiscountsData() {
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

        // 2. Fetch current discount codes
        const { data: discountsData, error: discountsError } = await supabase
          .from('discounts')
          .select('*')
          .eq('tutor_id', tutorRecord.id)
          .order('created_at', { ascending: false })

        if (!discountsError && discountsData) {
          setDiscounts(discountsData as Discount[])
        }
      } catch (err) {
        console.error('Unexpected error loading discounts:', err)
      } finally {
        setLoading(false)
      }
    }

    loadDiscountsData()
  }, [supabase])

  const handleCreateDiscount = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!tutorId || !code || !validUntil) {
      setMessage({ type: 'error', text: 'Please fill in all discount fields.' })
      return
    }

    const cleanedCode = code.trim().toUpperCase()
    if (!/^[A-Z0-9]{3,15}$/.test(cleanedCode)) {
      setMessage({ type: 'error', text: 'Discount code must be alphanumeric and between 3-15 characters.' })
      return
    }

    const expiryDate = new Date(validUntil + 'T23:59:59')
    if (expiryDate.getTime() < Date.now()) {
      setMessage({ type: 'error', text: 'Expiry date must be in the future.' })
      return
    }

    setSubmitting(true)
    setMessage(null)

    try {
      const { data, error } = await supabase
        .from('discounts')
        .insert({
          tutor_id: tutorId,
          code: cleanedCode,
          discount_percent: Number(discountPercent) || 0,
          discount_amount: null,
          max_usage: Number(maxUsage) || 50,
          used_count: 0,
          valid_until: expiryDate.toISOString()
        })
        .select()
        .single()

      if (error) throw error

      setDiscounts(prev => [data as Discount, ...prev])
      setMessage({ type: 'success', text: `Promo code ${cleanedCode} created successfully! 🏷️` })
      
      // Reset form
      setCode('')
      setDiscountPercent(20)
      setMaxUsage(50)
      setValidUntil('')

      setTimeout(() => setMessage(null), 3000)
    } catch (err: any) {
      console.error('Error creating discount:', err)
      setMessage({ type: 'error', text: err.message || 'Failed to create discount code.' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteDiscount = async (id: string) => {
    if (!confirm('Are you sure you want to delete this discount code?')) return

    try {
      const { error } = await supabase
        .from('discounts')
        .delete()
        .eq('id', id)

      if (error) throw error

      setDiscounts(prev => prev.filter(d => d.id !== id))
      setMessage({ type: 'success', text: 'Discount code deleted.' })
      setTimeout(() => setMessage(null), 3000)
    } catch (err: any) {
      console.error('Error deleting discount:', err)
      setMessage({ type: 'error', text: 'Failed to delete discount.' })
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
          Discounts & Offers
        </h1>
        <p className="text-white/40 text-sm mt-1">Configure discount codes, percentages, special deals, and monitor usage limits.</p>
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
        {/* Left Form: Create Discount */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 space-y-4 self-start">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-purple-400/80 mb-2">
            Create Promo Code
          </h3>
          
          <form onSubmit={handleCreateDiscount} className="space-y-4">
            <div>
              <label className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block">Promo Code</label>
              <input
                type="text"
                required
                placeholder="e.g. COSMIC20"
                value={code}
                onChange={e => setCode(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-400/40 focus:bg-white/[0.05] transition-all text-sm font-mono uppercase"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block">Percent Off (%)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  required
                  value={discountPercent}
                  onChange={e => setDiscountPercent(Math.min(100, Math.max(1, parseInt(e.target.value) || 0)))}
                  className="w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-400/40 focus:bg-white/[0.05] transition-all text-sm"
                />
              </div>
              <div>
                <label className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block">Max Usage</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={maxUsage}
                  onChange={e => setMaxUsage(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-400/40 focus:bg-white/[0.05] transition-all text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-white/40 text-[10px] uppercase tracking-wider font-semibold mb-2 block">Expiration Date</label>
              <input
                type="date"
                required
                min={new Date().toISOString().split('T')[0]}
                value={validUntil}
                onChange={e => setValidUntil(e.target.value)}
                className="w-full bg-white/[0.03] border border-white/5 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-purple-400/40 focus:bg-white/[0.05] transition-all text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-purple-500/80 hover:bg-purple-500 disabled:opacity-50 text-white font-semibold rounded-xl transition-all text-sm cursor-pointer shadow-[0_0_15px_rgba(168,85,247,0.15)] flex items-center justify-center gap-2"
            >
              {submitting ? 'Creating Code…' : '✨ Generate Discount Code'}
            </button>
          </form>
        </div>

        {/* Right List: Active Codes */}
        <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <h3 className="font-semibold text-white tracking-tight" style={{ fontFamily: "'Georgia', serif" }}>
              Active Promo Codes
            </h3>
            <span className="text-[10px] text-purple-400/60 uppercase tracking-widest font-semibold">
              {discounts.length} Active Templates
            </span>
          </div>

          {discounts.length > 0 ? (
            <div className="space-y-4">
              {discounts.map((discount) => {
                const expiry = new Date(discount.valid_until)
                const isExpired = expiry.getTime() < Date.now()
                
                return (
                  <div key={discount.id} className="flex items-center justify-between p-4 bg-white/[0.01] border border-white/5 rounded-xl hover:border-purple-500/20 transition-all">
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-xs bg-purple-500/10 text-purple-300 border border-purple-500/20 px-3 py-1.5 rounded-lg select-all">
                        {discount.code}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-white">
                          {discount.discount_percent}% Off Session Bookings
                        </p>
                        <p className="text-[10px] text-white/40 mt-0.5">
                          Expires: {expiry.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} 
                          {isExpired && <span className="text-rose-400 ml-1.5 font-bold uppercase">(Expired)</span>}
                        </p>
                        <p className="text-[10px] text-white/30">
                          Max Usage: {discount.max_usage} Limit
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-white/40 font-semibold shrink-0">
                        {discount.used_count} used
                      </span>
                      <button
                        onClick={() => handleDeleteDiscount(discount.id)}
                        className="p-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 hover:text-rose-300 rounded-lg transition-all cursor-pointer border border-rose-500/20"
                        title="Delete code"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
              <span className="text-3xl">🏷️</span>
              <div>
                <p className="text-sm font-semibold text-white/80">No discount codes configured yet</p>
                <p className="text-xs text-white/40 mt-1 max-w-xs">Create promotional codes in the template form to offer discount sessions to seekers.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
