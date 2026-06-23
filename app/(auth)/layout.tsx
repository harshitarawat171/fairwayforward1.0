import Link from 'next/link'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mesh-bg min-h-screen flex flex-col items-center justify-center px-4">
      <Link href="/" className="mb-10 flex items-center gap-2 group">
        <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-accent-foreground font-bold text-sm">
          FF
        </div>
        <span className="text-xl font-bold tracking-tight">
          Fairway<span className="text-accent">Forward</span>
        </span>
      </Link>
      <div className="w-full max-w-[400px]">{children}</div>
    </div>
  )
}
