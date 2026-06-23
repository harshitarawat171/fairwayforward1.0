import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatCurrency } from '@/lib/utils'

export default async function DrawsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: entries } = await supabase
    .from('draw_entries')
    .select('*, draw:draws(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Draw History</h1>
        <p className="text-muted-foreground mt-1">Every draw you've been entered in.</p>
      </div>

      {!entries || entries.length === 0 ? (
        <Card className="border-dashed bg-transparent">
          <CardContent className="py-16 text-center text-muted-foreground">
            <p className="text-lg font-semibold mb-2">No draws yet</p>
            <p className="text-sm">Once you have scores on file, you'll be entered automatically.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {entries.map((entry: any) => (
            <Card key={entry.id}>
              <CardHeader className="flex flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="text-lg">{entry.draw ? formatDate(entry.draw.month) : 'Draw'}</CardTitle>
                  <CardDescription>Pool: {formatCurrency(Number(entry.draw?.total_pool ?? 0))}</CardDescription>
                </div>
                <Badge variant={entry.is_winner ? 'success' : 'outline'}>
                  {entry.is_winner ? `🏆 ${entry.match_count} matched!` : `${entry.match_count} matched`}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-3">
                  {entry.draw?.drawn_numbers?.map((n: number) => (
                    <div
                      key={n}
                      className={`draw-ball w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${entry.scores_snapshot?.includes(n) ? 'matched' : ''}`}
                    >
                      {n}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">Your scores: {entry.scores_snapshot?.join(', ')}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
