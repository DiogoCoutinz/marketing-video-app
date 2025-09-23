// src/lib/supabase/client.ts

import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  console.log('🌐 BROWSER CLIENT: Creating browser client')
  console.log('🌐 BROWSER CLIENT: URL exists:', !!process.env.NEXT_PUBLIC_SUPABASE_URL)
  console.log('🌐 BROWSER CLIENT: Anon key exists:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  
  const client = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
  
  console.log('🌐 BROWSER CLIENT: Client created successfully')
  return client
}
