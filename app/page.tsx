import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase-server'

export default async function RootPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    const { data: profile } = await supabase
      .from('users').select('role, subscription_status').eq('id', user.id).single()
    if (profile?.role === 'admin') redirect('/admin')
    else if (profile?.subscription_status === 'active') redirect('/dashboard')
    else redirect('/subscribe')
  }

  redirect('/home')
}
