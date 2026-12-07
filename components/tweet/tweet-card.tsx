import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { cn } from 'cn'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import type { FeedTweet } from '@/lib/types'
import { formatRelativeTime } from './format-time'
import { LikeButton } from './like-button'
import { TweetMenu } from './tweet-menu'

export function TweetCard({
  tweet,
  viewerId,
  highlighted = false,
  redirectOnDelete = false,
}: {
  tweet: FeedTweet
  viewerId: string
  highlighted?: boolean
  /** Go home after the viewer deletes this tweet (used on thread pages). */
  redirectOnDelete?: boolean
}) {
  const profileHref = `/u/${tweet.username}`
  const threadHref = `/tweet/${tweet.id}`
  const initial = (tweet.display_name.trim()[0] ?? tweet.username[0] ?? '?').toUpperCase()
  const contentClass = cn(
    'whitespace-pre-wrap break-words',
    highlighted ? 'text-lg' : 'text-sm'
  )

  // Links and buttons are siblings throughout: no interactive element is nested in another.
  return (
    <article className={cn('flex gap-3 border-b px-4 py-3', highlighted && 'bg-muted/40')}>
      <Link href={profileHref} aria-label={`${tweet.display_name}'s profile`} className="shrink-0">
        <Avatar size="lg">
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-1.5 text-sm">
            <Link href={profileHref} className="group flex min-w-0 items-baseline gap-x-1.5">
              <span className="truncate font-semibold group-hover:underline">
                {tweet.display_name}
              </span>
              <span className="truncate text-muted-foreground">@{tweet.username}</span>
            </Link>
            <span className="text-muted-foreground" aria-hidden="true">
              ·
            </span>
            <time dateTime={tweet.created_at} className="text-muted-foreground">
              {formatRelativeTime(tweet.created_at)}
            </time>
            {tweet.updated_at && <span className="text-xs text-muted-foreground">(edited)</span>}
          </div>
          {tweet.author_id === viewerId && (
            <TweetMenu
              tweetId={tweet.id}
              content={tweet.content}
              redirectOnDelete={redirectOnDelete}
            />
          )}
        </div>

        {highlighted ? (
          <p className={cn(contentClass, 'mt-1')}>{tweet.content}</p>
        ) : (
          <Link href={threadHref} className={cn(contentClass, 'mt-0.5 block')}>
            {tweet.content}
          </Link>
        )}

        <div className="mt-2 flex items-center gap-6 text-muted-foreground">
          <Link
            href={threadHref}
            aria-label={`${tweet.reply_count} ${tweet.reply_count === 1 ? 'reply' : 'replies'}`}
            className="inline-flex items-center gap-1.5 text-sm hover:text-foreground"
          >
            <MessageCircle className="size-4" />
            <span className="tabular-nums">{tweet.reply_count}</span>
          </Link>
          <LikeButton tweetId={tweet.id} liked={tweet.liked_by_me} count={tweet.like_count} />
        </div>
      </div>
    </article>
  )
}
