import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { Target, Trophy, HeartHandshake, ArrowRight } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [
    { data: profile },
    { data: scores },
    { data: claims },
    { data: latestDraw },
  ] = await Promise.all([
    supabase.from('users').select('*, charity:charities(name)').eq('id', user.id).single(),
    supabase.from('scores').select('*').eq('user_id', user.id).order('played_on', { ascending: false }),
    supabase.from('prize_claims').select('prize_amount, status').eq('user_id', user.id),
    supabase.from('draw_entries').select('*, draw:draws(*)').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ])

  const totalWon = (claims ?? []).filter(c => c.status === 'paid').reduce((s, c) => s + Number(c.prize_amount), 0)
  const firstName = profile?.full_name?.split(' ')[0] || 'there'

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Hey, {firstName} 👋</h1>
        <p className="text-muted-foreground mt-1">Here's where things stand this month.</p>
      </div>

      {/* Stats row */}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <Target className="h-5 w-5 text-accent" />
              <Badge variant={scores && scores.length >= 5 ? 'success' : 'warning'}>
                {scores?.length ?? 0}/5
              </Badge>
            </div>
            <p className="text-2xl font-black">{scores?.length ?? 0}</p>
            <p className="text-sm text-muted-foreground">Scores on file</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <Trophy className="h-5 w-5 text-accent" />
              <Badge variant="outline">Lifetime</Badge>
            </div>
            <p className="text-2xl font-black">{formatCurrency(totalWon)}</p>
            <p className="text-sm text-muted-foreground">Total won</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <HeartHandshake className="h-5 w-5 text-accent" />
              <Badge variant="accent">{profile?.charity_contribution_pct ?? 10}%</Badge>
            </div>
            <p className="text-2xl font-black truncate">{(profile?.charity as any)?.name ?? 'None yet'}</p>
            <p className="text-sm text-muted-foreground">Your charity</p>
          </CardContent>
        </Card>
      </div>

      {/* Latest draw */}
      {latestDraw?.draw && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Latest draw result</CardTitle>
              <Badge variant={latestDraw.is_winner ? 'success' : 'outline'}>
                {latestDraw.is_winner ? `${latestDraw.match_count}-match winner!` : `${latestDraw.match_count} matched`}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2 mb-4">
              {(latestDraw.draw as any).drawn_numbers?.map((n: number) => (
                <div
                  key={n}
                  className={`draw-ball w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${latestDraw.scores_snapshot?.includes(n) ? 'matched' : ''}`}
                >
                  {n}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Your scores: {latestDraw.scores_snapshot?.join(', ')}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Quick actions */}
      <div className="grid sm:grid-cols-2 gap-4">
        <Card className="border-dashed hover:border-accent/50 transition-colors">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="font-semibold">Add a score</p>
              <p className="text-sm text-muted-foreground">Keep your entries current</p>
            </div>
            <Button variant="accent" size="sm" asChild>
              <Link href="/dashboard/scores"><ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
        <Card className="border-dashed hover:border-accent/50 transition-colors">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="font-semibold">{(profile?.charity as any)?.name ? 'Change charity' : 'Choose a charity'}</p>
              <p className="text-sm text-muted-foreground">Direct your impact</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/charity"><ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
