import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { CheckCircle2 } from 'lucide-react'

const features = [
  'Track up to 5 recent scores',
  'Automatic monthly draw entry',
  'Choose your charity + set % contribution',
  'Email notifications for every draw',
  'Full draw history and winnings tracker',
]

export default function SubscribePage() {
  return (
    <div className="min-h-screen mesh-bg">
      <div className="container py-24">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-black tracking-tight">Choose your plan</h1>
          <p className="mt-3 text-muted-foreground">Both plans include everything. Stripe checkout isn't configured yet — see README to set it up.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-6 max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle>Monthly</CardTitle>
              <CardDescription>Flexible, cancel any time</CardDescription>
              <p className="text-4xl font-black pt-4">$15<span className="text-base font-normal text-muted-foreground">/mo</span></p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2">
                {features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-accent mt-0.5 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Button variant="outline" className="w-full" disabled>Requires Stripe setup</Button>
            </CardContent>
          </Card>
          <Card className="border-2 border-accent relative">
            <div className="absolute -top-3 left-6 bg-accent text-accent-foreground text-xs font-bold px-3 py-1 rounded-full">Best value</div>
            <CardHeader>
              <CardTitle>Yearly</CardTitle>
              <CardDescription>2 months free vs monthly</CardDescription>
              <p className="text-4xl font-black pt-4">$150<span className="text-base font-normal text-muted-foreground">/yr</span></p>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2">
                {features.map(f => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="h-4 w-4 text-accent mt-0.5 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Button variant="accent" className="w-full" disabled>Requires Stripe setup</Button>
            </CardContent>
          </Card>
        </div>
        <p className="text-center text-sm text-muted-foreground mt-8">
          Already set up Stripe?{' '}
          <Link href="/login" className="text-accent hover:underline">Sign in to your account</Link>
        </p>
      </div>
    </div>
  )
}
