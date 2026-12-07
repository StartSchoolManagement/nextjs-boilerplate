'use client'

import { useActionState, useState } from 'react'
import { cn } from 'cn'

import { createTweet } from '@/app/actions/tweets'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { TWEET_MAX, type ActionResult } from '@/lib/types'

export function TweetComposer({
  parentId,
  placeholder = "What's happening?",
}: {
  parentId?: string
  placeholder?: string
}) {
  const [content, setContent] = useState('')
  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult, formData: FormData) => {
      const result = await createTweet(prev, formData)
      if (!result.error) setContent('')
      return result
    },
    {}
  )

  const length = content.length
  const over = length > TWEET_MAX
  const canSubmit = content.trim().length > 0 && !over && !pending

  return (
    <form action={formAction} className="flex flex-col gap-2 border-b px-4 py-3">
      {parentId && <input type="hidden" name="parent_id" value={parentId} />}
      <Textarea
        name="content"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-invalid={over || undefined}
        rows={2}
      />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <div className="flex items-center justify-end gap-3">
        <span
          className={cn(
            'text-xs tabular-nums',
            over ? 'font-medium text-destructive' : 'text-muted-foreground'
          )}
        >
          {length}/{TWEET_MAX}
        </span>
        <Button type="submit" disabled={!canSubmit}>
          {pending ? 'Posting...' : parentId ? 'Reply' : 'Post'}
        </Button>
      </div>
    </form>
  )
}
