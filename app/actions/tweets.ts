'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/server'
import { getViewerId } from '@/lib/queries'
import { TWEET_MAX, type ActionResult } from '@/lib/types'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Returns the trimmed content, or an error message. */
function validateContent(raw: unknown): { content: string } | { error: string } {
  if (typeof raw !== 'string') return { error: 'Tweet cannot be empty' }
  // Browsers submit textarea line breaks as CRLF; count and store them as one character.
  const content = raw.replace(/\r\n?/g, '\n').trim()
  if (content.length === 0) return { error: 'Tweet cannot be empty' }
  if (content.length > TWEET_MAX) {
    return { error: `Tweet is too long (max ${TWEET_MAX} characters)` }
  }
  return { content }
}

export async function createTweet(
  prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const viewerId = await getViewerId()
  if (!viewerId) return { error: 'Not signed in' }

  const checked = validateContent(formData.get('content'))
  if ('error' in checked) return checked

  const rawParent = formData.get('parent_id')
  let parentId: string | null = null
  if (typeof rawParent === 'string' && rawParent !== '') {
    if (!UUID_PATTERN.test(rawParent)) return { error: 'Invalid tweet to reply to' }
    parentId = rawParent
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('tweets')
    .insert({ author_id: viewerId, parent_id: parentId, content: checked.content })

  if (error) {
    // 23503: the parent tweet was deleted in the meantime.
    if (error.code === '23503') return { error: 'That tweet no longer exists' }
    return { error: 'Could not post your tweet. Try again.' }
  }

  revalidatePath('/', 'layout')
  return {}
}

export async function updateTweet(id: string, content: string): Promise<ActionResult> {
  const viewerId = await getViewerId()
  if (!viewerId) return { error: 'Not signed in' }

  const checked = validateContent(content)
  if ('error' in checked) return checked
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) return { error: 'Not allowed' }

  const supabase = await createClient()
  // RLS scopes the update to the viewer's own rows.
  const { data, error } = await supabase
    .from('tweets')
    .update({ content: checked.content })
    .eq('id', id)
    .select('id')

  if (error) return { error: 'Could not save your tweet. Try again.' }
  if (data.length === 0) return { error: 'Not allowed' }

  revalidatePath('/', 'layout')
  return {}
}

/**
 * `redirectHome` is for pages that cannot render once the tweet is gone (its own
 * thread, or the thread of one of its replies).
 */
export async function deleteTweet(id: string, redirectHome = false): Promise<ActionResult> {
  const viewerId = await getViewerId()
  if (!viewerId) return { error: 'Not signed in' }
  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) return { error: 'Not allowed' }

  const supabase = await createClient()
  // RLS scopes the delete to the viewer's own rows; replies cascade.
  const { data, error } = await supabase.from('tweets').delete().eq('id', id).select('id')

  if (error) return { error: 'Could not delete your tweet. Try again.' }
  if (data.length === 0) return { error: 'Not allowed' }

  revalidatePath('/', 'layout')
  if (redirectHome) redirect('/')
  return {}
}
