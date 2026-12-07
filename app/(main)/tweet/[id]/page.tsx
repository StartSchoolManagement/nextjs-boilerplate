import { notFound } from 'next/navigation'
import { TweetCard } from '@/components/tweet/tweet-card'
import { TweetComposer } from '@/components/tweet/tweet-composer'
import { TweetList } from '@/components/tweet/tweet-list'
import { getReplies, getTweet, getViewer } from '@/lib/queries'

export default async function TweetPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const viewer = await getViewer()
  const { id } = await params

  const tweet = await getTweet(id)
  if (!tweet) notFound()

  const [parent, replies] = await Promise.all([
    tweet.parent_id ? getTweet(tweet.parent_id) : null,
    getReplies(tweet.id),
  ])

  return (
    <>
      {parent && <TweetCard tweet={parent} viewerId={viewer.id} redirectOnDelete />}
      <TweetCard tweet={tweet} viewerId={viewer.id} highlighted redirectOnDelete />
      <TweetComposer parentId={tweet.id} placeholder="Post your reply" />
      <TweetList tweets={replies} viewerId={viewer.id} emptyText="No replies yet." />
    </>
  )
}
