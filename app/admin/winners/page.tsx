import { createClient, createServiceClient } from '@/lib/supabase-server'
import { revalidatePath } from 'next/cache'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'

async function reviewClaim(formData: FormData) {
  'use server'
  const supabase = createClient()
  const id = formData.get('id') as string
  const status = formData.get('status') as string
  const admin_notes = formData.get('admin_notes') as string
  await supabase.from('prize_claims').update({
    status,
    admin_notes: admin_notes || null,
    reviewed_at: new Date().toISOString(),
    ...(status === 'paid' ? { paid_at: new Date().toISOString() } : {}),
  }).eq('id', id)
  revalidatePath('/admin/winners')
}

export default async function AdminWinnersPage() {
  const supabase = createServiceClient()
  const { data: claims } = await supabase
    .from('prize_claims')
    .select('*, user:users(full_name, email)')
    .order('submitted_at', { ascending: false })

  const statusVariant: Record<string, any> = {
    pending: 'warning', approved: 'success', paid: 'success', rejected: 'destructive',
  }

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Winners</h1>
        <p className="text-muted-foreground mt-1">Verify claims and approve payouts.</p>
      </div>

      {!claims || claims.length === 0 ? (
        <p className="text-sm text-muted-foreground">No prize claims yet.</p>
      ) : (
        <div className="space-y-4">
          {claims.map((claim: any) => (
            <Card key={claim.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-lg">{claim.user?.full_name ?? 'Unknown'}</CardTitle>
                  <CardDescription>{claim.user?.email} · {formatDate(claim.submitted_at)}</CardDescription>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black">{formatCurrency(Number(claim.prize_amount))}</p>
                  <Badge variant={statusVariant[claim.status] ?? 'outline'} className="mt-1 capitalize">{claim.status}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">{claim.match_tier}-number match · Proof: {claim.proof_url ? 'Submitted' : 'Not submitted'}</p>
                {(claim.status === 'pending' || claim.status === 'approved') && (
                  <form action={reviewClaim} className="flex flex-wrap gap-3 items-end">
                    <input type="hidden" name="id" value={claim.id} />
                    <input name="admin_notes" placeholder="Admin notes (optional)" className="h-9 flex-1 rounded-xl border border-input bg-input/30 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
                    {claim.status === 'pending' && (
                      <>
                        <button name="status" value="approved" type="submit" className="h-9 px-4 rounded-xl bg-emerald-500/20 text-emerald-400 text-sm font-semibold hover:bg-emerald-500/30 transition-colors border border-emerald-500/30">Approve</button>
                        <button name="status" value="rejected" type="submit" className="h-9 px-4 rounded-xl bg-red-500/20 text-red-400 text-sm font-semibold hover:bg-red-500/30 transition-colors border border-red-500/30">Reject</button>
                      </>
                    )}
                    {claim.status === 'approved' && (
                      <button name="status" value="paid" type="submit" className="h-9 px-4 rounded-xl bg-accent text-accent-foreground text-sm font-semibold hover:brightness-110 transition-all">Mark paid</button>
                    )}
                  </form>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
