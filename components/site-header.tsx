import Link from 'next/link'
import { signOut } from '@/app/actions/auth'
import { Button } from '@/components/ui/button'
import { getViewer } from '@/lib/queries'

export async function SiteHeader() {
  const viewer = await getViewer()

  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-12 w-full max-w-xl items-center justify-between gap-4 px-4">
        <Link href="/" className="text-base font-semibold tracking-tight">
          Twittah
        </Link>
        <nav className="flex min-w-0 items-center gap-2">
          <Link
            href={`/u/${viewer.username}`}
            className="truncate text-sm text-muted-foreground hover:text-foreground"
          >
            @{viewer.username}
          </Link>
          <form action={signOut}>
            <Button type="submit" variant="outline" size="sm">
              Log out
            </Button>
          </form>
        </nav>
      </div>
    </header>
  )
}
