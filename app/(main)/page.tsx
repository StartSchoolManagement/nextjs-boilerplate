import { FeedTabs } from '@/components/feed-tabs'
import { TweetComposer } from '@/components/tweet/tweet-composer'
import { TweetList } from '@/components/tweet/tweet-list'
import { getFeed, getViewer } from '@/lib/queries'
import type { FeedTab } from '@/lib/types'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
  const viewer = await getViewer()
  const { tab: tabParam } = await searchParams
  const tab: FeedTab = tabParam === 'following' ? 'following' : 'all'
  const tweets = await getFeed(tab)

  return (
    <>
      <TweetComposer />
      <FeedTabs active={tab} />
      <TweetList
        tweets={tweets}
        viewerId={viewer.id}
        emptyText={
          tab === 'following'
            ? 'Follow people to see their tweets here.'
            : 'No tweets yet. Be the first to post.'
        }
      />
    </>
  )
}
