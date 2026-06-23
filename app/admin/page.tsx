import { createServiceClient } from '@/lib/supabase-server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { Users, Trophy, ShieldCheck, TrendingUp } from 'lucide-react'

export default async function AdminPage() {
  const supabase = createServiceClient()

  const [
    { count: totalUsers },
    { count: activeSubscribers },
    { count: pendingClaims },
    { data: jackpot },
    { data: latestDraw },
  ] = await Promise.all([
    supabase.from('users').select('*', { count: 'exact', head: true }),
    supabase.from('users').select('*', { count: 'exact', head: true }).eq('subscription_status', 'active'),
    supabase.from('prize_claims').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('settings').select('value').eq('key', 'jackpot_balance').single(),
    supabase.from('draws').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])

  const stats = [
    { label: 'Total users', value: String(totalUsers ?? 0), icon: Users, color: 'text-blue-400' },
    { label: 'Active subscribers', value: String(activeSubscribers ?? 0), icon: TrendingUp, color: 'text-emerald-400' },
    { label: 'Current jackpot', value: formatCurrency(Number(jackpot?.value ?? 0)), icon: Trophy, color: 'text-accent' },
    { label: 'Pending claims', value: String(pendingClaims ?? 0), icon: ShieldCheck, color: 'text-amber-400', href: '/admin/winners' },
  ]

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Admin overview</h1>
        <p className="text-muted-foreground mt-1">Platform health at a glance.</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(stat => (
          <Card key={stat.label} className={stat.href ? 'hover:border-accent/50 transition-colors' : ''}>
            <CardContent className="p-6">
              <stat.icon className={`h-5 w-5 mb-3 ${stat.color}`} />
              <p className="text-2xl font-black">{stat.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{stat.label}</p>
              {stat.href && <Link href={stat.href} className="text-xs text-accent hover:underline mt-1 block">Review →</Link>}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle>Latest draw</CardTitle></CardHeader>
        <CardContent>
          {latestDraw ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold capitalize">{latestDraw.status} · {latestDraw.draw_type}</p>
                <p className="text-sm text-muted-foreground">{latestDraw.month}</p>
              </div>
              <Link href={`/admin/draws`} className="text-sm text-accent hover:underline">View draws →</Link>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No draws yet. <Link href="/admin/draws" className="text-accent hover:underline">Create one →</Link></p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
