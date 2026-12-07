import type { Database } from './database.types'

type NonNull<T> = { [K in keyof T]: NonNullable<T[K]> }
type FeedRow = Database['public']['Views']['feed_tweets']['Row']
type StatsRow = Database['public']['Views']['profile_stats']['Row']

// View columns are generated as nullable; only parent_id and updated_at really are.
export type FeedTweet = NonNull<Omit<FeedRow, 'parent_id' | 'updated_at'>> &
  Pick<FeedRow, 'parent_id' | 'updated_at'>
export type ProfileStats = NonNull<StatsRow>
export type Viewer = { id: string; username: string; display_name: string }
export type ActionResult = { error?: string }
export type FeedTab = 'all' | 'following'

export const TWEET_MAX = 280
export const BIO_MAX = 160
export const DISPLAY_NAME_MAX = 50
export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/
