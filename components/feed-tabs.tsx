import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { FeedTab } from '@/lib/types'

const TABS: { tab: FeedTab; label: string; href: string }[] = [
  { tab: 'all', label: 'All', href: '/' },
  { tab: 'following', label: 'Following', href: '/?tab=following' },
]

export function FeedTabs({ active }: { active: FeedTab }) {
  return (
    <nav aria-label="Feed" className="flex border-b">
      {TABS.map(({ tab, label, href }) => {
        const isActive = tab === active
        return (
          <Link
            key={tab}
            href={href}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              '-mb-px flex-1 border-b-2 px-4 py-3 text-center text-sm font-medium transition-colors',
              isActive
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground'
            )}
          >
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
