import 'server-only'

import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from './server'
import type { FeedTab, FeedTweet, ProfileStats, Viewer } from './types'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const FEED_LIMIT = 50

/** Verified user id from the session cookie, or null when logged out. */
export const getViewerId = cache(async (): Promise<string | null> => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  return data?.claims?.sub ?? null
})

/** The logged-in user's profile, or null when logged out or the profile row is missing. */
export const getViewerProfile = cache(async (): Promise<Viewer | null> => {
  const id = await getViewerId()
  if (!id) return null

  const supabase = await createClient()
  const { data } = await supabase
    .from('profiles')
    .select('id, username, display_name')
    .eq('id', id)
    .maybeSingle()
  return data
})

/** The logged-in user's profile. Redirects to the login page when there is none. */
export const getViewer = cache(async (): Promise<Viewer> => {
  const viewer = await getViewerProfile()
  if (!viewer) redirect('/auth/login')
  return viewer
})

export async function getFeed(tab: FeedTab): Promise<FeedTweet[]> {
  const supabase = await createClient()
  let query = supabase.from('feed_tweets').select('*').is('parent_id', null)
  if (tab === 'following') query = query.eq('author_followed_by_me', true)

  const { data, error } = await query
    .order('created_at', { ascending: false })
    .limit(FEED_LIMIT)
  if (error) throw new Error(error.message)
  return data as FeedTweet[]
}

export async function getTweet(id: string): Promise<FeedTweet | null> {
  if (!UUID_PATTERN.test(id)) return null

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('feed_tweets')
    .select('*')
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as FeedTweet | null
}

export async function getReplies(tweetId: string): Promise<FeedTweet[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('feed_tweets')
    .select('*')
    .eq('parent_id', tweetId)
    .order('created_at', { ascending: true })
  if (error) throw new Error(error.message)
  return data as FeedTweet[]
}

export async function getProfile(username: string): Promise<ProfileStats | null> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('profile_stats')
    .select('*')
    .eq('username', username.toLowerCase())
    .maybeSingle()
  if (error) throw new Error(error.message)
  return data as ProfileStats | null
}

export async function getProfileTweets(profileId: string): Promise<FeedTweet[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('feed_tweets')
    .select('*')
    .eq('author_id', profileId)
    .is('parent_id', null)
    .order('created_at', { ascending: false })
    .limit(FEED_LIMIT)
  if (error) throw new Error(error.message)
  return data as FeedTweet[]
}
