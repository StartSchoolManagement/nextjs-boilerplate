'use client'

import { useState, useTransition } from 'react'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { cn } from 'cn'

import { deleteTweet, updateTweet } from '@/app/actions/tweets'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Textarea } from '@/components/ui/textarea'
import { TWEET_MAX } from '@/lib/types'

export function TweetMenu({
  tweetId,
  content,
  redirectOnDelete = false,
}: {
  tweetId: string
  content: string
  /** Go home after deleting, for pages that cannot render without this tweet. */
  redirectOnDelete?: boolean
}) {
  const [pending, startTransition] = useTransition()
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const [draft, setDraft] = useState(content)
  const [error, setError] = useState<string | null>(null)

  const over = draft.length > TWEET_MAX
  const canSave = draft.trim().length > 0 && !over && !pending

  function open(which: 'edit' | 'delete') {
    setDraft(content)
    setError(null)
    setDialog(which)
  }

  function close(isOpen: boolean) {
    if (!isOpen && !pending) setDialog(null)
  }

  function save() {
    startTransition(async () => {
      const result = await updateTweet(tweetId, draft)
      if (result.error) {
        setError(result.error)
        return
      }
      setDialog(null)
    })
  }

  function remove() {
    startTransition(async () => {
      // With redirectOnDelete the action redirects and no result comes back.
      const result = await deleteTweet(tweetId, redirectOnDelete)
      if (result?.error) {
        setError(result.error)
        return
      }
      setDialog(null)
    })
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-xs" className="-my-0.5 shrink-0" />}
          aria-label="Tweet options"
        >
          <MoreHorizontal />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => open('edit')}>
            <Pencil />
            Edit
          </DropdownMenuItem>
          <DropdownMenuItem variant="destructive" onClick={() => open('delete')}>
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={dialog === 'edit'} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit tweet</DialogTitle>
          </DialogHeader>
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label="Tweet text"
            aria-invalid={over || undefined}
            rows={3}
          />
          <div className="flex items-center justify-between gap-3">
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
            <span
              className={cn(
                'shrink-0 text-xs tabular-nums',
                over ? 'font-medium text-destructive' : 'text-muted-foreground'
              )}
            >
              {draft.length}/{TWEET_MAX}
            </span>
          </div>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />} disabled={pending}>
              Cancel
            </DialogClose>
            <Button onClick={save} disabled={!canSave}>
              {pending ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === 'delete'} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete tweet?</DialogTitle>
            <DialogDescription>
              This cannot be undone. Replies to this tweet are deleted too.
            </DialogDescription>
          </DialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />} disabled={pending}>
              Cancel
            </DialogClose>
            <Button variant="destructive" onClick={remove} disabled={pending}>
              {pending ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
