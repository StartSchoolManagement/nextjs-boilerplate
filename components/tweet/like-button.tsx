'use client'

import { useOptimistic, useTransition } from 'react'
import { Heart } from 'lucide-react'
import { cn } from 'cn'

import { toggleLike } from '@/app/actions/likes'

export function LikeButton({
  tweetId,
  liked,
  count,
}: {
  tweetId: string
  liked: boolean
  count: number
}) {
  const [pending, startTransition] = useTransition()
  const [optimistic, setOptimistic] = useOptimistic({ liked, count })

  function handleClick() {
    // A second click while the first request is in flight is ignored,
    // so the server state and the button can never drift apart.
    if (pending) return
    startTransition(async () => {
      setOptimistic({ liked: !liked, count: Math.max(0, count + (liked ? -1 : 1)) })
      // On failure the optimistic state rolls back to the server values by itself.
      await toggleLike(tweetId, liked)
    })
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={optimistic.liked}
      aria-label={optimistic.liked ? 'Unlike' : 'Like'}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md text-sm outline-none hover:text-rose-600 focus-visible:ring-3 focus-visible:ring-ring/50',
        optimistic.liked && 'text-rose-600'
      )}
    >
      <Heart className={cn('size-4', optimistic.liked && 'fill-current')} />
      <span className="tabular-nums">{optimistic.count}</span>
    </button>
  )
}
