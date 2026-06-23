import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

async function updateCharity(formData: FormData) {
  'use server'
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const charity_id = formData.get('charity_id') as string
  const charity_contribution_pct = Number(formData.get('pct'))

  await supabase.from('users').update({ charity_id, charity_contribution_pct }).eq('id', user.id)
  revalidatePath('/dashboard/charity')
}

export default async function CharityPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [{ data: profile }, { data: charities }] = await Promise.all([
    supabase.from('users').select('charity_id, charity_contribution_pct').eq('id', user.id).single(),
    supabase.from('charities').select('*').eq('is_active', true).order('name'),
  ])

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">My Charity</h1>
        <p className="text-muted-foreground mt-1">Choose where your subscription contribution goes.</p>
      </div>

      <form action={updateCharity} className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(charities ?? []).map((charity) => (
            <label key={charity.id} className="cursor-pointer">
              <input type="radio" name="charity_id" value={charity.id} defaultChecked={profile?.charity_id === charity.id} className="sr-only" />
              <div className={`rounded-2xl border p-4 transition-all hover:border-accent/50 peer-checked:border-accent peer-checked:bg-accent/5 ${profile?.charity_id === charity.id ? 'border-accent bg-accent/5' : 'border-border/60'}`}>
                <p className="font-semibold text-sm">{charity.name}</p>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{charity.description}</p>
              </div>
            </label>
          ))}
          {(!charities || charities.length === 0) && (
            <p className="text-sm text-muted-foreground col-span-full">No charities added yet. Ask an admin to add some.</p>
          )}
        </div>

        <Card>
          <CardContent className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <label htmlFor="pct" className="text-sm font-semibold">Contribution %</label>
              <Badge variant="accent" className="text-sm">{profile?.charity_contribution_pct ?? 10}%</Badge>
            </div>
            <input
              id="pct"
              name="pct"
              type="range"
              min={10}
              max={100}
              step={5}
              defaultValue={profile?.charity_contribution_pct ?? 10}
              className="w-full accent-amber-500"
            />
            <p className="text-xs text-muted-foreground">Minimum 10% of your subscription goes to your charity.</p>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-accent text-accent-foreground font-semibold hover:brightness-110 transition-all"
            >
              Save preferences
            </button>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
