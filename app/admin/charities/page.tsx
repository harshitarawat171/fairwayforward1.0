import { createClient, createServiceClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Trash2 } from 'lucide-react'

async function addCharity(formData: FormData) {
  'use server'
  const supabase = createClient()
  const name = formData.get('name') as string
  const slug = formData.get('slug') as string
  const description = formData.get('description') as string
  const { error } = await supabase.from('charities').insert({ name, slug, description })
  if (error) redirect(`/admin/charities?error=${encodeURIComponent(error.message)}`)
  revalidatePath('/admin/charities')
}

async function deleteCharity(formData: FormData) {
  'use server'
  const supabase = createClient()
  await supabase.from('charities').delete().eq('id', formData.get('id') as string)
  revalidatePath('/admin/charities')
}

export default async function AdminCharitiesPage({ searchParams }: { searchParams: { error?: string } }) {
  const supabase = createServiceClient()
  const { data: charities } = await supabase.from('charities').select('*').order('name')

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Charities</h1>
        <p className="text-muted-foreground mt-1">Manage the charities subscribers can support.</p>
      </div>

      {searchParams.error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          {decodeURIComponent(searchParams.error)}
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>Add charity</CardTitle></CardHeader>
        <CardContent>
          <form action={addCharity} className="grid sm:grid-cols-3 gap-4">
            <input name="name" placeholder="Charity name" required className="h-11 rounded-xl border border-input bg-input/30 px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <input name="slug" placeholder="url-slug" required className="h-11 rounded-xl border border-input bg-input/30 px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <input name="description" placeholder="Short description" className="h-11 rounded-xl border border-input bg-input/30 px-4 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            <button type="submit" className="h-11 px-6 rounded-xl bg-accent text-accent-foreground font-semibold hover:brightness-110 transition-all sm:col-start-3">
              Add charity
            </button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {(charities ?? []).map((c: any) => (
          <Card key={c.id}>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold">{c.name}</p>
                <p className="text-sm text-muted-foreground">/{c.slug}</p>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={c.is_active ? 'success' : 'outline'}>{c.is_active ? 'Active' : 'Inactive'}</Badge>
                <form action={deleteCharity}>
                  <input type="hidden" name="id" value={c.id} />
                  <button type="submit" className="h-9 w-9 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-destructive transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </CardContent>
          </Card>
        ))}
        {(!charities || charities.length === 0) && <p className="text-sm text-muted-foreground">No charities yet.</p>}
      </div>
    </div>
  )
}
