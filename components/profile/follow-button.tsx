'use client'

import { useOptimistic, useState, useTransition } from 'react'
import { toggleFollow } from '@/app/actions/profile'
import { Button } from '@/components/ui/button'

export function FollowButton({
  profileId,
  following,
}: {
  profileId: string
  following: boolean
}) {
  const [optimisticFollowing, setOptimisticFollowing] = useOptimistic(following)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  function handleClick() {
    startTransition(async () => {
      setError(null)
      setOptimisticFollowing(!following)
      const result = await toggleFollow(profileId, following)
      if (result.error) setError(result.error)
    })
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant={optimisticFollowing ? 'outline' : 'default'}
        aria-pressed={optimisticFollowing}
        disabled={pending}
        onClick={handleClick}
      >
        {optimisticFollowing ? 'Following' : 'Follow'}
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
