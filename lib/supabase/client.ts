import { createBrowserClient } from '@supabase/auth-helpers-nextjs'

export function createClient(
  supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!,
  supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
) {
  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}
