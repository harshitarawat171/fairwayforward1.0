import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ArrowRight, Trophy, HeartHandshake, Target, Zap, Shield, Users } from 'lucide-react'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center text-accent-foreground font-bold text-xs">FF</div>
            <span className="font-bold tracking-tight">Fairway<span className="text-accent">Forward</span></span>
          </Link>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" asChild><Link href="/login">Sign in</Link></Button>
            <Button variant="accent" size="sm" asChild><Link href="/signup">Get started</Link></Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="mesh-bg relative overflow-hidden">
        <div className="container py-24 md:py-36 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-1.5 text-xs font-semibold text-accent mb-8 animate-fade-in">
            <Zap className="h-3 w-3" />
            Monthly draws · Real prizes · Real charity impact
          </div>
          <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-[1.05] mb-6 animate-fade-up">
            Golf scores that<br />
            <span className="text-accent">change lives.</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-xl mx-auto mb-10 animate-fade-up">
            Log your rounds, enter the monthly draw, and watch your subscription
            fund prizes <em>and</em> a charity you actually care about.
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap animate-fade-up">
            <Button variant="accent" size="xl" asChild>
              <Link href="/signup">Start for free <ArrowRight className="ml-2 h-5 w-5" /></Link>
            </Button>
            <Button variant="outline" size="xl" asChild>
              <Link href="#how">How it works</Link>
            </Button>
          </div>
          
          {/* Stats */}
          <div className="mt-20 grid grid-cols-3 gap-8 max-w-lg mx-auto border-t border-border/50 pt-10">
            {[
              { value: '100%', label: 'Pool from subscriptions' },
              { value: '10%+', label: 'To your charity' },
              { value: 'Monthly', label: 'Draw frequency' },
            ].map(stat => (
              <div key={stat.label}>
                <p className="text-2xl font-black text-accent">{stat.value}</p>
                <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="container py-24">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-black tracking-tight">Three things happen every month</h2>
          <p className="mt-3 text-muted-foreground max-w-md mx-auto">No separate ticket. Your subscription and your scores are your entry.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { icon: Target, title: 'Log your scores', desc: 'Add up to 5 recent rounds (scores 1–45). That\'s your entry into this month\'s draw — no extra steps.', color: 'text-blue-400' },
            { icon: Trophy, title: 'Numbers are drawn', desc: '5 numbers between 1–45 are drawn monthly. Match 3, 4, or 5 of your scores to win a share of the prize pool.', color: 'text-accent' },
            { icon: HeartHandshake, title: 'Charity gets paid', desc: 'A portion of your subscription goes to your chosen charity every month — win or lose.', color: 'text-emerald-400' },
          ].map(item => (
            <Card key={item.title} className="border-border/60 hover:border-accent/30 transition-colors">
              <CardContent className="p-8">
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary mb-5 ${item.color}`}>
                  <item.icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Prize tiers */}
      <section className="border-y border-border/50 bg-secondary/30 py-24">
        <div className="container">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black tracking-tight">Prize tiers</h2>
            <p className="mt-3 text-muted-foreground">The entire prize pool comes from active subscriptions that month.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6 max-w-3xl mx-auto">
            {[
              { match: '3 numbers', share: '25%', note: 'Split among all 3-match winners', tier: 'Bronze' },
              { match: '4 numbers', share: '35%', note: 'Split among all 4-match winners', tier: 'Silver' },
              { match: '5 numbers', share: '40%', note: 'Jackpot — rolls over if no winner', tier: 'Jackpot' },
            ].map(tier => (
              <div key={tier.tier} className="glass rounded-2xl p-6 text-center">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest mb-3">{tier.tier}</p>
                <p className="text-4xl font-black text-accent mb-1">{tier.share}</p>
                <p className="font-semibold mb-2">of the pool</p>
                <p className="text-xs text-muted-foreground">{tier.note}</p>
                <div className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-full bg-secondary px-3 py-1">
                  <span className="text-xs font-medium">{tier.match}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container py-24 text-center">
        <h2 className="text-4xl font-black tracking-tight mb-4">Ready to play?</h2>
        <p className="text-muted-foreground mb-8 max-w-sm mx-auto">Subscribe, log your first score, and you're in this month's draw.</p>
        <Button variant="accent" size="xl" asChild>
          <Link href="/signup">Create your account <ArrowRight className="ml-2 h-5 w-5" /></Link>
        </Button>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/50 py-8">
        <div className="container flex items-center justify-between text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} FairwayForward</span>
          <span>Prize draws may be subject to gambling regulation in your jurisdiction.</span>
        </div>
      </footer>
    </div>
  )
}
