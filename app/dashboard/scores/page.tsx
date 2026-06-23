import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import { Trash2, Plus } from 'lucide-react'

async function addScore(formData: FormData) {
  'use server'
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const score = Number(formData.get('score'))
  const played_on = formData.get('played_on') as string

  if (!score || score < 1 || score > 45) {
    redirect('/dashboard/scores?error=Score must be between 1 and 45')
  }
  if (!played_on) {
    redirect('/dashboard/scores?error=Please select a date')
  }

  const { error } = await supabase.from('scores').insert({ user_id: user.id, score, played_on })

  if (error) {
    if (error.code === '23505') {
      redirect('/dashboard/scores?error=You already have a score for that date')
    }
    redirect('/dashboard/scores?error=Could not save score. Try again.')
  }

  revalidatePath('/dashboard/scores')
}

async function deleteScore(formData: FormData) {
  'use server'
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const id = formData.get('id') as string
  await supabase.from('scores').delete().eq('id', id).eq('user_id', user.id)
  revalidatePath('/dashboard/scores')
}

export default async function ScoresPage({
  searchParams,
}: {
  searchParams: { error?: string }
}) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: scores } = await supabase
    .from('scores')
    .select('*')
    .eq('user_id', user.id)
    .order('played_on', { ascending: false })

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">My Scores</h1>
        <p className="text-muted-foreground mt-1">Keep your 5 most recent rounds on file. They're your entry into every draw.</p>
      </div>

      <div className="grid md:grid-cols-[1fr_1.5fr] gap-8">
        {/* Add score form */}
        <Card>
          <CardHeader>
            <CardTitle>Add a score</CardTitle>
            <CardDescription>
              {scores && scores.length >= 5
                ? 'Adding a new score will remove your oldest.'
                : `${5 - (scores?.length ?? 0)} slot${(5 - (scores?.length ?? 0)) !== 1 ? 's' : ''} remaining.`}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {searchParams.error && (
              <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {decodeURIComponent(searchParams.error)}
              </div>
            )}
            <form action={addScore} className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="score" className="text-sm font-medium">Score (1–45)</label>
                <input
                  id="score"
                  name="score"
                  type="number"
                  min={1}
                  max={45}
                  required
                  placeholder="e.g. 18"
                  className="flex h-11 w-full rounded-xl border border-input bg-input/30 px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="played_on" className="text-sm font-medium">Date played</label>
                <input
                  id="played_on"
                  name="played_on"
                  type="date"
                  required
                  className="flex h-11 w-full rounded-xl border border-input bg-input/30 px-4 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-accent text-accent-foreground font-semibold hover:brightness-110 transition-all active:scale-[0.97] flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" /> Add score
              </button>
            </form>
          </CardContent>
        </Card>

        {/* Scores list */}
        <div>
          <h2 className="font-bold mb-4">Your scores</h2>
          {!scores || scores.length === 0 ? (
            <Card className="border-dashed bg-transparent">
              <CardContent className="py-12 text-center text-sm text-muted-foreground">
                No scores yet. Add your first round above.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {scores.map((s, i) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-2xl border border-border/60 bg-card px-5 py-4 animate-slide-in"
                  style={{ animationDelay: `${i * 0.05}s` }}
                >
                  <div className="flex items-center gap-4">
                    <div className="score-ball w-12 h-12 rounded-full flex items-center justify-center text-lg font-black text-accent-foreground">
                      {s.score}
                    </div>
                    <div>
                      <p className="font-semibold">{formatDate(s.played_on)}</p>
                      <p className="text-xs text-muted-foreground">Score: {s.score}</p>
                    </div>
                  </div>
                  <form action={deleteScore}>
                    <input type="hidden" name="id" value={s.id} />
                    <button
                      type="submit"
                      className="h-9 w-9 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
