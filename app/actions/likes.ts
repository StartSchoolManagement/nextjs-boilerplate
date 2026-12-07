'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/server'
import { getViewerId } from '@/lib/queries'
import type { ActionResult } from '@/lib/types'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const UNIQUE_VIOLATION = '23505'
const FOREIGN_KEY_VIOLATION = '23503'

export async function toggleLike(
  tweetId: string,
  currentlyLiked: boolean
): Promise<ActionResult> {
  const viewerId = await getViewerId()
  if (!viewerId) return { error: 'Not signed in' }
  if (typeof tweetId !== 'string' || !UUID_PATTERN.test(tweetId)) {
    return { error: 'Tweet not found' }
  }

  const supabase = await createClient()

  if (currentlyLiked) {
    // Deleting a like that is already gone is a no-op, so this is idempotent.
    const { error } = await supabase
      .from('likes')
      .delete()
      .eq('tweet_id', tweetId)
      .eq('user_id', viewerId)
    if (error) return { error: 'Could not unlike. Try again.' }
  } else {
    const row = { tweet_id: tweetId, user_id: viewerId }
    let { error } = await supabase
      .from('likes')
      .upsert(row, { onConflict: 'tweet_id,user_id', ignoreDuplicates: true })

    // Fallback when the upsert itself is rejected (e.g. column privileges):
    // a plain insert, where "already liked" counts as success.
    if (error && error.code !== FOREIGN_KEY_VIOLATION) {
      const retry = await supabase.from('likes').insert(row)
      error = retry.error?.code === UNIQUE_VIOLATION ? null : retry.error
    }

    if (error) {
      if (error.code === FOREIGN_KEY_VIOLATION) return { error: 'Tweet not found' }
      return { error: 'Could not like. Try again.' }
    }
  }

  revalidatePath('/', 'layout')
  return {}
}
