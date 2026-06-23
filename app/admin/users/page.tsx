import { createServiceClient } from '@/lib/supabase-server'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'

export default async function AdminUsersPage() {
  const supabase = createServiceClient()
  const { data: users } = await supabase
    .from('users').select('*, charity:charities(name)').order('created_at', { ascending: false })

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-black tracking-tight">Users</h1>
        <p className="text-muted-foreground mt-1">{users?.length ?? 0} registered users.</p>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-border/60">
        <table className="w-full text-sm">
          <thead className="border-b border-border/60 bg-secondary/40 text-left">
            <tr>
              {['Name', 'Email', 'Status', 'Plan', 'Charity', 'Role', 'Joined'].map(h => (
                <th key={h} className="px-4 py-3 text-xs uppercase tracking-wider text-muted-foreground font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/40">
            {(users ?? []).map((u: any) => (
              <tr key={u.id} className="hover:bg-secondary/20 transition-colors">
                <td className="px-4 py-3 font-medium">{u.full_name || '—'}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                <td className="px-4 py-3">
                  <Badge variant={u.subscription_status === 'active' ? 'success' : 'outline'} className="capitalize">
                    {u.subscription_status}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground capitalize">{u.subscription_plan ?? '—'}</td>
                <td className="px-4 py-3 text-muted-foreground">{u.charity?.name ?? '—'}</td>
                <td className="px-4 py-3">
                  <Badge variant={u.role === 'admin' ? 'accent' : 'outline'} className="capitalize">{u.role}</Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{formatDate(u.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
