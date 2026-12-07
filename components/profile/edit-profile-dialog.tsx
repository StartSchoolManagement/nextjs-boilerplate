'use client'

import { useActionState, useState } from 'react'
import { updateProfile } from '@/app/actions/profile'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { BIO_MAX, DISPLAY_NAME_MAX, type ActionResult } from '@/lib/types'

export function EditProfileDialog({
  displayName,
  bio,
}: {
  displayName: string
  bio: string
}) {
  const [open, setOpen] = useState(false)
  // Controlled fields: React resets uncontrolled inputs after a form action,
  // which would wipe the user's input when the action returns an error.
  const [name, setName] = useState(displayName)
  const [bioText, setBioText] = useState(bio)
  // Hides an error from an earlier attempt when the dialog is reopened.
  const [showError, setShowError] = useState(false)

  const [state, formAction, pending] = useActionState(
    async (prev: ActionResult, formData: FormData): Promise<ActionResult> => {
      const result = await updateProfile(prev, formData)
      if (!result.error) setOpen(false)
      setShowError(Boolean(result.error))
      return result
    },
    {}
  )

  function handleOpenChange(next: boolean) {
    if (next) {
      setName(displayName)
      setBioText(bio)
      setShowError(false)
    }
    setOpen(next)
  }

  const nameInvalid = name.trim().length < 1 || name.trim().length > DISPLAY_NAME_MAX
  const bioInvalid = bioText.trim().length > BIO_MAX

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={<Button variant="outline" />}>Edit profile</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit profile</DialogTitle>
        </DialogHeader>
        <form action={formAction} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="display_name">Display name</Label>
            <Input
              id="display_name"
              name="display_name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={DISPLAY_NAME_MAX}
              required
            />
          </div>
          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="bio">Bio</Label>
              <span
                className={
                  bioInvalid ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'
                }
              >
                {bioText.trim().length}/{BIO_MAX}
              </span>
            </div>
            <Textarea
              id="bio"
              name="bio"
              value={bioText}
              onChange={(e) => setBioText(e.target.value)}
              rows={3}
            />
          </div>
          {state.error && showError && !pending && (
            <p role="alert" className="text-sm text-destructive">
              {state.error}
            </p>
          )}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending || nameInvalid || bioInvalid}>
              {pending ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
