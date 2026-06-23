import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate } from '@/lib/utils'

export default async function WinningsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: claims } = await supabase
    .from('prize_claims')
    .select('*')
    .eq('user_id', user.id)
    .order('submitted_at', { ascending: false })

  const totalPaid = (claims ?? []).filter(c => c.status === 'paid').reduce((s, c) => s + Number(c.prize_amount), 0)

  const statusVariant: Record<string, any> = {
    pending: 'warning', approved: 'success', paid: 'success', rejected: 'destructive',
  }

  return (
    <div className="space-y-8 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Winnings</h1>
          <p className="text-muted-foreground mt-1">Your prize claims and payout status.</p>
        </div>
        {totalPaid > 0 && (
          <div className="text-right">
            <p className="text-3xl font-black text-accent">{formatCurrency(totalPaid)}</p>
            <p className="text-xs text-muted-foreground">Total received</p>
          </div>
        )}
      </div>

      {!claims || claims.length === 0 ? (
        <Card className="border-dashed bg-transparent">
          <CardContent className="py-16 text-center text-muted-foreground">
            <p className="text-lg font-semibold mb-2">No winnings yet</p>
            <p className="text-sm">Match 3+ numbers in a draw to see your prizes here.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {claims.map((claim) => (
            <Card key={claim.id}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="text-lg">{claim.match_tier}-number match</CardTitle>
                  <CardDescription>{formatDate(claim.submitted_at)}</CardDescription>
                </div>
                <div className="text-right">
                  <p className="text-xl font-black">{formatCurrency(Number(claim.prize_amount))}</p>
                  <Badge variant={statusVariant[claim.status] ?? 'outline'} className="mt-1 capitalize">{claim.status}</Badge>
                </div>
              </CardHeader>
              {claim.status === 'pending' && !claim.proof_url && (
                <CardContent>
                  <p className="text-sm text-muted-foreground">Contact an admin to submit proof for this claim.</p>
                </CardContent>
              )}
              {claim.admin_notes && (
                <CardContent>
                  <p className="text-sm text-muted-foreground">{claim.admin_notes}</p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
