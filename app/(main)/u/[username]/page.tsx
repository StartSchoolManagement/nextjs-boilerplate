import { notFound } from 'next/navigation'
import { ProfileHeader } from '@/components/profile/profile-header'
import { TweetList } from '@/components/tweet/tweet-list'
import { getProfile, getProfileTweets, getViewer } from '@/lib/queries'

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ username: string }>
}) {
  const viewer = await getViewer()
  const { username } = await params

  const profile = await getProfile(username)
  if (!profile) notFound()

  const tweets = await getProfileTweets(profile.id)
  const isOwnProfile = profile.id === viewer.id

  return (
    <>
      <ProfileHeader profile={profile} isOwnProfile={isOwnProfile} />
      <TweetList
        tweets={tweets}
        viewerId={viewer.id}
        emptyText={isOwnProfile ? "You haven't tweeted yet." : 'No tweets yet.'}
      />
    </>
  )
}
