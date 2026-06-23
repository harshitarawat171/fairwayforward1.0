import Link from 'next/link'
import { createClient } from '@/lib/supabase-server'
import { redirect } from 'next/navigation'
import { signout } from '@/lib/auth-actions'
import { LayoutDashboard, Target, Trophy, HeartHandshake, Gift, LogOut } from 'lucide-react'

const navLinks = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/scores', label: 'My Scores', icon: Target },
  { href: '/dashboard/draws', label: 'Draw History', icon: Trophy },
  { href: '/dashboard/charity', label: 'My Charity', icon: HeartHandshake },
  { href: '/dashboard/winnings', label: 'Winnings', icon: Gift },
]

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('users').select('full_name, email').eq('id', user.id).single()

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border/50 bg-card/30">
        <div className="p-6 border-b border-border/50">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-accent-foreground font-bold text-xs">FF</div>
            <span className="font-bold tracking-tight text-sm">Fairway<span className="text-accent">Forward</span></span>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navLinks.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="p-3 border-t border-border/50">
          <div className="px-3 py-2 mb-1">
            <p className="text-xs font-semibold truncate">{profile?.full_name || profile?.email}</p>
            <p className="text-xs text-muted-foreground truncate">{profile?.email}</p>
          </div>
          <form action={signout}>
            <button
              type="submit"
              className="flex w-full items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-x-hidden">
        <div className="container max-w-4xl py-10">{children}</div>
      </main>
    </div>
  )
}
