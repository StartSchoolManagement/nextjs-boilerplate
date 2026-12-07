'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/server'
import { getViewerId } from '@/lib/queries'
import { BIO_MAX, DISPLAY_NAME_MAX, type ActionResult } from '@/lib/types'

const UNIQUE_VIOLATION = '23505'

export async function toggleFollow(
  profileId: string,
  currentlyFollowing: boolean
): Promise<ActionResult> {
  const viewerId = await getViewerId()
  if (!viewerId) return { error: 'Not signed in' }
  if (profileId === viewerId) return { error: 'You cannot follow yourself' }

  const supabase = await createClient()

  if (currentlyFollowing) {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', viewerId)
      .eq('following_id', profileId)
    if (error) return { error: 'Could not unfollow. Try again.' }
  } else {
    const row = { follower_id: viewerId, following_id: profileId }
    const { error: upsertError } = await supabase
      .from('follows')
      .upsert(row, { onConflict: 'follower_id,following_id', ignoreDuplicates: true })

    if (upsertError) {
      // Upsert can be refused on column privileges (insert-only grant).
      // A plain insert is enough; an existing row means we already follow.
      const { error } = await supabase.from('follows').insert(row)
      if (error && error.code !== UNIQUE_VIOLATION) {
        return { error: 'Could not follow. Try again.' }
      }
    }
  }

  revalidatePath('/', 'layout')
  return {}
}

export async function updateProfile(
  prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const viewerId = await getViewerId()
  if (!viewerId) return { error: 'Not signed in' }

  const rawName = formData.get('display_name')
  const rawBio = formData.get('bio')
  const display_name = typeof rawName === 'string' ? rawName.trim() : ''
  const bio = typeof rawBio === 'string' ? rawBio.replace(/\r\n?/g, '\n').trim() : ''

  if (display_name.length < 1) return { error: 'Display name is required' }
  if (display_name.length > DISPLAY_NAME_MAX) {
    return { error: `Display name must be ${DISPLAY_NAME_MAX} characters or fewer` }
  }
  if (bio.length > BIO_MAX) {
    return { error: `Bio must be ${BIO_MAX} characters or fewer` }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name, bio })
    .eq('id', viewerId)
    .select('id')
  if (error || data.length === 0) return { error: 'Could not update profile. Try again.' }

  revalidatePath('/', 'layout')
  return {}
}
