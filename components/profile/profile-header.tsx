import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import type { ProfileStats } from '@/lib/types'
import { EditProfileDialog } from './edit-profile-dialog'
import { FollowButton } from './follow-button'

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <span>
      <span className="font-semibold text-foreground">{value}</span>{' '}
      <span className="text-muted-foreground">{label}</span>
    </span>
  )
}

export function ProfileHeader({
  profile,
  isOwnProfile,
}: {
  profile: ProfileStats
  isOwnProfile: boolean
}) {
  return (
    <header className="border-b px-4 py-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size="lg">
            <AvatarFallback>{profile.display_name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold leading-tight">
              {profile.display_name}
            </h1>
            <p className="truncate text-sm text-muted-foreground">@{profile.username}</p>
          </div>
        </div>
        {isOwnProfile ? (
          <EditProfileDialog displayName={profile.display_name} bio={profile.bio} />
        ) : (
          <FollowButton profileId={profile.id} following={profile.followed_by_me} />
        )}
      </div>

      {profile.bio && (
        <p className="mt-3 text-sm whitespace-pre-wrap break-words">{profile.bio}</p>
      )}

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Stat value={profile.following_count} label="Following" />
        <Stat
          value={profile.follower_count}
          label={profile.follower_count === 1 ? 'Follower' : 'Followers'}
        />
        <Stat value={profile.tweet_count} label={profile.tweet_count === 1 ? 'Tweet' : 'Tweets'} />
      </div>
    </header>
  )
}
