import type { FeedTweet } from '@/lib/types'
import { TweetCard } from './tweet-card'

export function TweetList({
  tweets,
  viewerId,
  emptyText,
}: {
  tweets: FeedTweet[]
  viewerId: string
  emptyText: string
}) {
  if (tweets.length === 0) {
    return <p className="px-4 py-10 text-center text-sm text-muted-foreground">{emptyText}</p>
  }

  return (
    <div>
      {tweets.map((tweet) => (
        <TweetCard key={tweet.id} tweet={tweet} viewerId={viewerId} />
      ))}
    </div>
  )
}
