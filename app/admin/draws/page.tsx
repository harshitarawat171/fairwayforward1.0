import { createClient, createServiceClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency } from '@/lib/utils'
import Link from 'next/link'
import { generateRandomDraw, generateAlgorithmicDraw, countMatches, calculatePrizePool, classifyWinners, distributePrizes } from '@/lib/draw-engine'

async function createDraw(formData: FormData) {
  'use server'
  const supabase = createClient()
  const month = formData.get('month') as string
  const draw_type = formData.get('draw_type') as string

  if (!month) redirect('/admin/draws?error=Please select a month')

  const { error } = await supabase.from('draws').insert({
    month: `${month}-01`,
    draw_type,
    status: 'draft',
  })

  if (error) {
    if (error.code === '23505') redirect('/admin/draws?error=A draw already exists for that month')
    redirect('/admin/draws?error=Could not create draw')
  }
  revalidatePath('/admin/draws')
}

async function publishDraw(formData: FormData) {
  'use server'
  const drawId = formData.get('draw_id') as string
  const drawType = formData.get('draw_type') as 'random' | 'algorithmic'

  const supabase = createServiceClient()

  // Get active subscribers
  const { data: activeUsers } = await supabase
    .from('users').select('id').eq('subscription_status', 'active')

  if (!activeUsers || activeUsers.length === 0) {
    redirect('/admin/draws?error=No active subscribers — cannot run draw')
  }

  const userIds = activeUsers.map((u: any) => u.id)

  const { data: allScores } = await supabase
    .from('scores').select('user_id, score').in('user_id', userIds)

  const scoresByUser = new Map<string, number[]>()
  for (const row of allScores ?? []) {
    const list = scoresByUser.get(row.user_id) ?? []
    list.push(row.score)
    scoresByUser.set(row.user_id, list)
  }

  const allScoreValues = (allScores ?? []).map((r: any) => r.score)
  const drawnNumbers = drawType === 'random'
    ? generateRandomDraw()
    : generateAlgorithmicDraw(allScoreValues)

  const entries = userIds.map((userId: string) => {
    const userScores = scoresByUser.get(userId) ?? []
    const matchCount = countMatches(userScores, drawnNumbers)
    return { user_id: userId, scores_snapshot: userScores, match_count: matchCount, is_winner: matchCount >= 3 }
  })

  const { data: poolSetting } = await supabase.from('settings').select('value').eq('key', 'pool_contribution_per_subscription').single()
  const { data: jackpotSetting } = await supabase.from('settings').select('value').eq('key', 'jackpot_balance').single()

  const pool = calculatePrizePool(userIds.length, Number(poolSetting?.value ?? 5))
  const winners = classifyWinners(entries)
  const dist = distributePrizes(winners, pool, Number(jackpotSetting?.value ?? 0))

  // Write draw_entries
  const { data: insertedEntries } = await supabase.from('draw_entries').insert(
    entries.map(e => ({ draw_id: drawId, ...e }))
  ).select('id, user_id, match_count')

  // Write prize_claims for winners
  const claims = (insertedEntries ?? [])
    .filter((e: any) => e.match_count >= 3)
    .map((e: any) => ({
      draw_entry_id: e.id,
      user_id: e.user_id,
      match_tier: e.match_count,
      prize_amount: e.match_count === 5 ? dist.perWinnerJackpot : e.match_count === 4 ? dist.perWinner4Match : dist.perWinner3Match,
    }))

  if (claims.length > 0) await supabase.from('prize_claims').insert(claims)

  // Update draw record
  await supabase.from('draws').update({
    status: 'published',
    drawn_numbers: drawnNumbers,
    jackpot_amount: dist.totalJackpotPaid,
    pool_4match: pool.pool4Match,
    pool_3match: pool.pool3Match,
    total_pool: pool.totalPool,
    subscriber_count_snapshot: userIds.length,
    jackpot_rolled_over: dist.jackpotRolledOver,
    published_at: new Date().toISOString(),
  }).eq('id', drawId)

  // Update jackpot balance
  await supabase.from('settings').update({ value: dist.newJackpotBalance }).eq('key', 'jackpot_balance')

  revalidatePath('/admin/draws')
  redirect('/admin/draws?success=Draw published successfully!')
}

export default async function AdminDrawsPage({
  searchParams,
}: {
  searchParams: { error?: string; success?: string }
}) {
  const supabase = createServiceClient()
  const { data: draws } = await supabase.from('draws').select('*').order('month', { ascending: false })
  const { data: activeCount } = await supabase.from('users').select('*', { count: 'exact', head: true }).eq('subscription_status', 'active')

  const draftDraws = (draws ?? []).filter((d: any) => d.status !== 'published')

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Draws</h1>
        <p className="text-muted-foreground mt-1">Create and publish monthly draws. Active subscribers: <strong>{(activeCount as any) ?? 0}</strong></p>
      </div>

      {searchParams.error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {decodeURIComponent(searchParams.error)}
        </div>
      )}
      {searchParams.success && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-400">
          {decodeURIComponent(searchParams.success)}
        </div>
      )}

      {/* Create new draw */}
      <Card>
        <CardHeader>
          <CardTitle>Create new draw</CardTitle>
          <CardDescription>Pick a month and type, then publish to run it.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={createDraw} className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <label className="text-sm font-medium">Month</label>
              <input type="month" name="month" required className="h-11 rounded-xl border border-input bg-input/30 px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Draw type</label>
              <select name="draw_type" className="h-11 rounded-xl border border-input bg-input/30 px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <option value="random">Random</option>
                <option value="algorithmic">Algorithmic (rarity-weighted)</option>
              </select>
            </div>
            <button type="submit" className="h-11 px-6 rounded-xl bg-secondary text-foreground font-semibold hover:bg-secondary/70 transition-all">
              Create draft
            </button>
          </form>
        </CardContent>
      </Card>

      {/* Draft draws - can be published */}
      {draftDraws.length > 0 && (
        <div>
          <h2 className="font-bold mb-4">Draft draws — ready to publish</h2>
          <div className="space-y-3">
            {draftDraws.map((draw: any) => (
              <Card key={draw.id} className="border-accent/30">
                <CardContent className="p-5 flex items-center justify-between flex-wrap gap-4">
                  <div>
                    <p className="font-semibold">{draw.month}</p>
                    <p className="text-sm text-muted-foreground capitalize">{draw.draw_type} draw</p>
                  </div>
                  <form action={publishDraw}>
                    <input type="hidden" name="draw_id" value={draw.id} />
                    <input type="hidden" name="draw_type" value={draw.draw_type} />
                    <button
                      type="submit"
                      className="h-10 px-5 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:brightness-110 transition-all"
                      onClick={(e) => {
                        if (!confirm('Publish this draw? This will notify all subscribers and cannot be undone.')) {
                          e.preventDefault()
                        }
                      }}
                    >
                      Publish draw
                    </button>
                  </form>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Published draws history */}
      <div>
        <h2 className="font-bold mb-4">Published draws</h2>
        <div className="space-y-3">
          {(draws ?? []).filter((d: any) => d.status === 'published').map((draw: any) => (
            <Card key={draw.id}>
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <p className="font-semibold">{formatDate(draw.month)}</p>
                  <p className="text-sm text-muted-foreground">
                    {draw.drawn_numbers?.join(', ')} · Pool: {formatCurrency(Number(draw.total_pool))}
                    {draw.jackpot_rolled_over && ' · Jackpot rolled over'}
                  </p>
                </div>
                <Badge variant="success">Published</Badge>
              </CardContent>
            </Card>
          ))}
          {(draws ?? []).filter((d: any) => d.status === 'published').length === 0 && (
            <p className="text-sm text-muted-foreground">No published draws yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}
