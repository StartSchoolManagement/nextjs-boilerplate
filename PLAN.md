# Twittah MVP Implementation Plan

> **For agentic workers:** execute phase by phase. Phases 0-2 are serial (main session). Phase 3 is three parallel sub-agents with disjoint file ownership. Phases 4-5 are serial again. Steps use `- [ ]` checkboxes for tracking.

**Goal:** A Twitter clone MVP: email auth, tweets (280 chars, edit/delete), likes, follows, replies in threads, profiles, and a home feed with All / Following tabs.

**Architecture:** Next.js 16 App Router, Server Components for all reads, Server Actions for all writes. Supabase Postgres with RLS on every table; two `security_invoker` views (`feed_tweets`, `profile_stats`) compute counts and per-viewer flags in the database, so pages run one query each. Session cookies are refreshed in `proxy.ts`.

**Tech stack:** Next.js 16.2.4, React 19.2, `@supabase/ssr` 0.12, `@supabase/supabase-js` 2.120, shadcn (`base-nova` style, Base UI primitives), Tailwind 4.

**Time budget:** 60 minutes total.

| Phase | What | Who | Budget |
|---|---|---|---|
| 0 | Preflight and decisions | main | 3 min |
| 1 | Database: schema, RLS, views, types | main | 10 min |
| 2 | Foundation: shared contracts and shell | main | 7 min |
| 3 | Features | 3 parallel agents | 20 min |
| 4 | Integration and verification | main | 12 min |
| 5 | Security check and wrap-up | main | 5 min |

---

## Status (updated 2026-12-07)

| Phase | State |
|---|---|
| 0 Preflight | Done. "Confirm email" is off. |
| 1 Database | Done. Migration `twittah_init` applied; security advisors clean; types in `lib/database.types.ts`. |
| 2 Foundation | Done. 10 shadcn components, `proxy.ts`, `lib/types.ts`, `lib/queries.ts`; Supabase clients typed with `Database`; typecheck, lint and build pass. |
| 3 Features (3 parallel agents) | Done. All three agents delivered; typecheck, lint and build pass. Nothing run in a browser yet. |
| 4 Integration and verification | Done. Browser pass and 20 RLS checks passed; review fixes applied. |
| 5 Security check and wrap-up | Done. Not committed. |

---

## Global constraints

- **Out of scope:** realtime, images, notifications, pagination, search, password reset, OAuth, retweets. Do not add them.
- **Next.js 16** (verified in `node_modules/next/dist/docs/`):
  - Middleware is now **Proxy**: the file is `proxy.ts` at the project root and exports `proxy`. There is no `middleware.ts`.
  - `params` and `searchParams` are **Promises**; always `await` them.
  - `cacheComponents` stays **off**. Every page reads cookies, so everything is dynamic.
  - After a mutation, call `revalidatePath` inside the Server Action. Use `useActionState` for form state and pending.
  - Agents read the relevant doc in `node_modules/next/dist/docs/01-app/` before writing code (AGENTS.md rule).
- **Supabase** (verified against current docs):
  - Env vars are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable key, not the legacy anon key).
  - Verify identity on the server with `supabase.auth.getClaims()`; the user id is `claims.sub`. Never trust `getSession()` on the server.
  - Use only the project-scoped MCP tools `mcp__supabase__*`. Before any migration, `get_project_url` must return `https://sqxtclgbcmgdajtzrqoi.supabase.co`.
- **shadcn `base-nova`** uses Base UI, not Radix: there is **no `asChild`**; composition uses the `render` prop. Read the generated file in `components/ui/` before using a component.
- **Existing helpers stay where they are:** `lib/client.ts`, `lib/server.ts`, `lib/middleware.ts`. No moving or renaming.
- **Writes** go through Server Actions only. Every action re-checks the viewer with `getClaims()`; RLS is the real enforcement.
- **No `.env` access** by any agent (guard hook blocks it). Nobody needs it.
- **Commits** only when Elias says so.
- **No test framework** in this hour. Verification is `npx tsc --noEmit`, `npm run lint`, `npm run build`, SQL-level RLS checks, and a scripted browser pass (Phase 4).

## Product decisions (change these before Phase 1 if you disagree)

1. **Feed toggle (decided by Elias).** Two tabs, no priority mixing. **All**: everyone's tweets, newest first. **Following**: only followed authors, newest first.
2. **Everything requires login.** Logged-out visitors are redirected to `/auth/login`. RLS grants nothing to `anon`.
3. **Username** is chosen at sign-up, lowercase `a-z 0-9 _`, 3-20 chars, immutable in the MVP. Display name and bio (max 160) are editable.
4. **Replies are tweets** with a `parent_id`. The home feed and profile show top-level tweets only. The thread page shows the parent (if any), the tweet, and its direct replies, oldest first. Replies can be replied to by opening them.
5. **Deleting a tweet deletes its replies** (cascade). Simplest correct behavior without tombstones.
6. **Edited tweets** show an "edited" marker (`updated_at` is set).
7. **Email confirmation: turn it OFF** for the MVP (Dashboard > Authentication > Sign In / Providers > Email > "Confirm email"). With it on, sign-up needs a confirm route and the built-in mailer is rate-limited to a couple of emails per hour, which kills testing. This is a manual dashboard toggle; the MCP cannot do it.

## Review focus

Failure modes most likely to bite, each pinned to a check in Phase 4:

1. A user edits or deletes someone else's tweet by calling the action with a foreign id. Expected: nothing changes (RLS).
2. Sign-up with a taken or malformed username. Expected: a readable form error, no orphan auth user without a profile.
3. Tweet of 281 chars or only whitespace, sent past the client check. Expected: rejected by the action and by the DB constraint.
4. Double-clicking like or follow. Expected: no error, state stays consistent (primary keys make it idempotent).
5. Opening `/tweet/<bad-id>` or `/u/<unknown>`. Expected: `notFound()`, not a crash.

---

## File map

```
proxy.ts                               P2  session refresh + auth redirect
lib/database.types.ts                  P1  generated
lib/types.ts                           P2  shared app types
lib/queries.ts                         P2  all reads
app/layout.tsx                         P2  metadata, font
app/page.tsx                           P2  DELETED (replaced by app/(main)/page.tsx)
components/ui/*                        P2  shadcn components

app/auth/login/page.tsx                A
app/auth/sign-up/page.tsx              A
app/actions/auth.ts                    A
components/auth/*                      A
components/site-header.tsx             A
app/(main)/layout.tsx                  A

components/tweet/*                     B
app/actions/tweets.ts                  B
app/actions/likes.ts                   B

app/(main)/page.tsx                    C
app/(main)/tweet/[id]/page.tsx         C
app/(main)/u/[username]/page.tsx       C
app/(main)/not-found.tsx               C
components/feed-tabs.tsx               C
components/profile/*                   C
app/actions/profile.ts                 C
```

Rule for Phase 3: an agent creates or edits **only** the files in its column. Need something in a shared file? Report it; do not edit.

---

## Phase 0: Preflight (main, 3 min) — DONE

- [x] Elias confirmed the product decisions above.
- [x] Elias turned **Confirm email** off in the dashboard.
- [x] `mcp__supabase__get_project_url` returns the Twittah URL. (Already checked during planning: correct project, zero tables, zero migrations.)
- [x] Read `lib/utils.ts`. `package.json` has an odd `cn` dependency and no `clsx` / `tailwind-merge`; make sure `cn()` actually works, fix deps if not. Result: fine, `cn` is shadcn's own replacement for both.
- [x] `npx tsc --noEmit` passes on the clean project.

## Phase 1: Database (main, 10 min) — DONE

One migration, `twittah_init`, applied with `mcp__supabase__apply_migration`.

### Schema

| Table | Columns | Notes |
|---|---|---|
| `profiles` | `id` uuid PK → `auth.users` cascade, `username` unique, `display_name`, `bio`, `created_at` | Row created by trigger on sign-up |
| `tweets` | `id` uuid PK, `author_id` → profiles cascade, `parent_id` → tweets cascade (nullable), `content`, `created_at`, `updated_at` (nullable) | `parent_id` null = top-level |
| `likes` | PK (`tweet_id`, `user_id`), `created_at` | |
| `follows` | PK (`follower_id`, `following_id`), `created_at` | No self-follow |

### RLS and privileges

All tables: RLS enabled, nothing for `anon`. Privileges are revoked and then granted per column, so even a correct-owner update cannot touch `author_id`, `parent_id`, or `username`.

| Table | select | insert | update | delete |
|---|---|---|---|---|
| `profiles` | any authenticated | none (trigger only) | own row; columns `display_name`, `bio` | none |
| `tweets` | any authenticated | `author_id = auth.uid()` | own row; column `content` | own row |
| `likes` | any authenticated | `user_id = auth.uid()` | none | own row |
| `follows` | any authenticated | `follower_id = auth.uid()` | none | own row |

### Migration SQL

```sql
-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 50),
  bio text not null default '' check (char_length(bio) <= 160),
  created_at timestamptz not null default now()
);

create table public.tweets (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  parent_id uuid references public.tweets (id) on delete cascade,
  content text not null
    check (char_length(content) <= 280 and char_length(btrim(content)) >= 1),
  created_at timestamptz not null default now(),
  updated_at timestamptz
);

create table public.likes (
  tweet_id uuid not null references public.tweets (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tweet_id, user_id)
);

create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

-- ---------- indexes ----------
create index tweets_feed_idx on public.tweets (created_at desc) where parent_id is null;
create index tweets_author_idx on public.tweets (author_id, created_at desc);
create index tweets_parent_idx on public.tweets (parent_id, created_at) where parent_id is not null;
create index likes_user_idx on public.likes (user_id);
create index follows_following_idx on public.follows (following_id);

-- ---------- triggers ----------
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_username text := lower(btrim(new.raw_user_meta_data ->> 'username'));
begin
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    v_username,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), v_username)
  );
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.set_tweet_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.content is distinct from old.content then
    new.updated_at := now();
  end if;
  return new;
end;
$$;
revoke execute on function public.set_tweet_updated_at() from public, anon, authenticated;

create trigger tweets_set_updated_at
  before update on public.tweets
  for each row execute function public.set_tweet_updated_at();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.tweets   enable row level security;
alter table public.likes    enable row level security;
alter table public.follows  enable row level security;

create policy "profiles: read" on public.profiles
  for select to authenticated using (true);
create policy "profiles: update own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "tweets: read" on public.tweets
  for select to authenticated using (true);
create policy "tweets: insert own" on public.tweets
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy "tweets: update own" on public.tweets
  for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "tweets: delete own" on public.tweets
  for delete to authenticated using (author_id = (select auth.uid()));

create policy "likes: read" on public.likes
  for select to authenticated using (true);
create policy "likes: insert own" on public.likes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "likes: delete own" on public.likes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "follows: read" on public.follows
  for select to authenticated using (true);
create policy "follows: insert own" on public.follows
  for insert to authenticated with check (follower_id = (select auth.uid()));
create policy "follows: delete own" on public.follows
  for delete to authenticated using (follower_id = (select auth.uid()));

-- ---------- privileges (explicit, column-level) ----------
revoke all on public.profiles, public.tweets, public.likes, public.follows
  from anon, authenticated;

grant select on public.profiles, public.tweets, public.likes, public.follows to authenticated;
grant update (display_name, bio) on public.profiles to authenticated;
grant insert (author_id, parent_id, content), update (content), delete on public.tweets to authenticated;
grant insert (tweet_id, user_id), delete on public.likes to authenticated;
grant insert (follower_id, following_id), delete on public.follows to authenticated;

-- ---------- views (security_invoker: RLS of the caller applies) ----------
create view public.feed_tweets with (security_invoker = true) as
select
  t.id, t.author_id, t.parent_id, t.content, t.created_at, t.updated_at,
  p.username, p.display_name,
  (select count(*) from public.likes l where l.tweet_id = t.id)::int as like_count,
  (select count(*) from public.tweets r where r.parent_id = t.id)::int as reply_count,
  exists (
    select 1 from public.likes l
    where l.tweet_id = t.id and l.user_id = (select auth.uid())
  ) as liked_by_me,
  exists (
    select 1 from public.follows f
    where f.follower_id = (select auth.uid()) and f.following_id = t.author_id
  ) as author_followed_by_me
from public.tweets t
join public.profiles p on p.id = t.author_id;

create view public.profile_stats with (security_invoker = true) as
select
  p.id, p.username, p.display_name, p.bio, p.created_at,
  (select count(*) from public.follows f where f.following_id = p.id)::int as follower_count,
  (select count(*) from public.follows f where f.follower_id = p.id)::int as following_count,
  (select count(*) from public.tweets t where t.author_id = p.id and t.parent_id is null)::int as tweet_count,
  exists (
    select 1 from public.follows f
    where f.follower_id = (select auth.uid()) and f.following_id = p.id
  ) as followed_by_me
from public.profiles p;

revoke all on public.feed_tweets, public.profile_stats from anon, authenticated;
grant select on public.feed_tweets, public.profile_stats to authenticated;
```

### Steps

- [x] Confirm project URL, then apply the migration as `twittah_init`.
- [x] `list_tables` (verbose): 4 tables, RLS enabled on all.
- [x] `get_advisors` for security and performance: zero errors. Fix anything flagged with a follow-up migration.
- [x] `generate_typescript_types` → write to `lib/database.types.ts`.

## Phase 2: Foundation (main, 7 min) — DONE

This phase fixes every contract the parallel agents share. Nothing here is edited in Phase 3.

- [x] `npx shadcn@latest add button input textarea label card tabs dialog dropdown-menu avatar separator`
- [x] Delete `app/page.tsx`. Update `app/layout.tsx` metadata to "Twittah".
- [x] Create `proxy.ts`:
  - `export async function proxy(request: NextRequest)` returns `updateSession(request)` from `@/lib/middleware`.
  - `config.matcher`: `'/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'`
  - `lib/middleware.ts` already redirects logged-out users to `/auth/login` and lets `/auth/*` through; leave it.
- [x] Create `lib/types.ts`:

```ts
import type { Database } from './database.types'

type NonNull<T> = { [K in keyof T]: NonNullable<T[K]> }
type FeedRow = Database['public']['Views']['feed_tweets']['Row']
type StatsRow = Database['public']['Views']['profile_stats']['Row']

// View columns are generated as nullable; only these two really are.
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
```

- [x] Create `lib/queries.ts` (server only, uses `createClient` from `@/lib/server`, typed with `Database`):

| Function | Returns | Behavior |
|---|---|---|
| `getViewerId()` | `Promise<string \| null>` | Wrapped in React `cache`. Verified `claims.sub` or `null`. Use it in actions and on auth pages (no redirect). |
| `getViewer()` | `Promise<Viewer>` | Wrapped in React `cache`. `getClaims()` → `claims.sub` → `profiles` row. No claims or no profile → `redirect('/auth/login')`. |
| `getFeed(tab: FeedTab)` | `Promise<FeedTweet[]>` | `feed_tweets` where `parent_id is null`. Order `created_at desc`, limit 50. `following` adds the filter `author_followed_by_me = true`. |
| `getTweet(id: string)` | `Promise<FeedTweet \| null>` | Returns `null` if `id` is not a UUID (regex check before querying) or not found. |
| `getReplies(tweetId: string)` | `Promise<FeedTweet[]>` | `parent_id = tweetId`, order `created_at asc`. |
| `getProfile(username: string)` | `Promise<ProfileStats \| null>` | From `profile_stats`, username lowercased. |
| `getProfileTweets(profileId: string)` | `Promise<FeedTweet[]>` | `author_id = profileId`, `parent_id is null`, newest first, limit 50. |

- [x] `npx tsc --noEmit` passes.

## Phase 3: Features (3 parallel agents, 20 min) — DONE (code written; runtime untested)

Dispatch all three in one message. Each agent gets: this plan's Global constraints, its own section, and the Shared contracts block below. Each agent finishes by running `npx tsc --noEmit` and reporting errors that are in **its own** files (errors about another agent's not-yet-existing files are expected).

### Shared contracts

```ts
// Agent A provides
// app/actions/auth.ts
signUp(prev: ActionResult, formData: FormData): Promise<ActionResult>   // fields: email, password, username, display_name
signIn(prev: ActionResult, formData: FormData): Promise<ActionResult>   // fields: email, password
signOut(): Promise<void>
// app/(main)/layout.tsx renders <SiteHeader /> + <main className="mx-auto w-full max-w-xl">{children}</main>

// Agent B provides
// app/actions/tweets.ts
createTweet(prev: ActionResult, formData: FormData): Promise<ActionResult> // fields: content, parent_id (optional)
updateTweet(id: string, content: string): Promise<ActionResult>
deleteTweet(id: string): Promise<ActionResult>
// app/actions/likes.ts
toggleLike(tweetId: string, currentlyLiked: boolean): Promise<ActionResult>
// components/tweet/tweet-composer.tsx   (client)
TweetComposer(props: { parentId?: string; placeholder?: string })
// components/tweet/tweet-list.tsx       (server)
TweetList(props: { tweets: FeedTweet[]; viewerId: string; emptyText: string })
// components/tweet/tweet-card.tsx       (server)
TweetCard(props: { tweet: FeedTweet; viewerId: string; highlighted?: boolean })

// Agent C provides
// app/actions/profile.ts
toggleFollow(profileId: string, currentlyFollowing: boolean): Promise<ActionResult>
updateProfile(prev: ActionResult, formData: FormData): Promise<ActionResult> // fields: display_name, bio
```

Routes: `/` (home, `?tab=following`), `/tweet/[id]`, `/u/[username]`, `/auth/login`, `/auth/sign-up`.

### Agent A: Auth and shell

**Files:** `app/auth/login/page.tsx`, `app/auth/sign-up/page.tsx`, `app/actions/auth.ts`, `components/auth/*`, `components/site-header.tsx`, `app/(main)/layout.tsx`

- [x] `signUp`: validate username against `^[a-z0-9_]{3,20}$` (after lowercasing), password min 8, display name 1-50. Call `supabase.auth.signUp({ email, password, options: { data: { username, display_name } } })`. On success `revalidatePath('/', 'layout')` then `redirect('/')`. Map any Supabase error to a readable message.
  - No username pre-check: logged-out users cannot read `profiles` (RLS). The trigger's unique constraint is the guard; it rolls back the auth user too. Map the resulting "Database error saving new user" to "Username is taken".
- [x] `signIn`: `signInWithPassword`; error → `{ error: 'Invalid email or password' }`; success → revalidate and `redirect('/')`.
- [x] `signOut`: `supabase.auth.signOut()`, revalidate, `redirect('/auth/login')`.
- [x] Login and sign-up pages: shadcn `Card` + client form components using `useActionState`, pending state on the button, link between the two pages. Already-authenticated visitors are redirected to `/`.
- [x] `SiteHeader` (async server component): "Twittah" link to `/`, link to `/u/{viewer.username}`, logout button (`<form action={signOut}>`). Uses `getViewer()`.
- [x] `app/(main)/layout.tsx` per the contract.

### Agent B: Tweets and likes

**Files:** `components/tweet/*`, `app/actions/tweets.ts`, `app/actions/likes.ts`

- [x] `createTweet`: trim content; reject empty or over `TWEET_MAX` with a readable error; insert `{ author_id: viewer.id, content, parent_id }`; `revalidatePath('/', 'layout')`.
- [x] `updateTweet` / `deleteTweet`: same validation for update; filter by `id` only and let RLS scope it; if zero rows affected return `{ error: 'Not allowed' }` (use `.select('id')` to count). Revalidate layout.
- [x] `toggleLike`: liked → delete, not liked → `upsert` with `ignoreDuplicates: true` (idempotent on double click). Revalidate layout.
- [x] `TweetComposer`: textarea, live counter `n/280` that turns destructive past the limit, submit disabled when empty or over, `useActionState`, clears on success, shows the error.
- [x] `TweetCard`: avatar initial, display name + `@username` linking to `/u/{username}`, relative time, "edited" if `updated_at`, content with `whitespace-pre-wrap break-words`, body links to `/tweet/{id}`. Footer: reply count (link to thread) and `LikeButton`. If `tweet.author_id === viewerId`, render `TweetMenu`.
- [x] `LikeButton` (client): `useOptimistic` for count and state, calls `toggleLike` in a transition.
- [x] `TweetMenu` (client): dropdown with Edit (dialog with textarea and counter → `updateTweet`) and Delete (confirm dialog → `deleteTweet`).
- [x] `TweetList`: maps to `TweetCard`, shows `emptyText` when empty.

### Agent C: Pages, profile, follows

**Files:** `app/(main)/page.tsx`, `app/(main)/tweet/[id]/page.tsx`, `app/(main)/u/[username]/page.tsx`, `app/(main)/not-found.tsx`, `components/feed-tabs.tsx`, `components/profile/*`, `app/actions/profile.ts`

- [x] Home: `await searchParams`; `tab = 'following'` if `?tab=following` else `'all'`. Render `TweetComposer`, `FeedTabs`, `TweetList` from `getFeed(tab)`. Empty text for Following: "Follow people to see their tweets here."
- [x] `FeedTabs`: two links (`/` and `/?tab=following`) styled as tabs with the active one marked. Plain links, no client state.
- [x] Thread page: `await params`; `getTweet(id)` or `notFound()`. If it has a `parent_id`, fetch and render the parent above it. Then the tweet (`highlighted`), `TweetComposer parentId={id} placeholder="Post your reply"`, then `getReplies(id)`.
- [x] Profile page: `getProfile(username)` or `notFound()`. Header with display name, `@username`, bio, follower / following / tweet counts. Own profile → `EditProfileDialog`; otherwise `FollowButton`. Then `TweetList` from `getProfileTweets`.
- [x] `toggleFollow`: reject following yourself; following → delete, else `upsert` with `ignoreDuplicates: true`. Revalidate layout.
- [x] `updateProfile`: display name 1-50, bio max `BIO_MAX`; update own row; revalidate layout.
- [x] `FollowButton` (client, `useOptimistic`), `EditProfileDialog` (client, `useActionState`, closes on success).
- [x] `not-found.tsx`: short message and link home.

## Phase 4: Integration and verification (main, 12 min) — DONE

- [x] `npx tsc --noEmit`, `npm run lint`, `npm run build`: all clean. No contract mismatches between agents.
- [x] Fix the redirect loop for a session without a profile row (`lib/queries.ts`: sign out when the profile is missing).
- [x] Confirm which like / follow insert path runs under the insert-only grants (upsert or plain-insert fallback).
- [x] Confirm the real Supabase errors for duplicate username and duplicate email map to the right messages.
- [x] `npm run dev`, then a browser pass with two accounts (alice, bob):
  - [x] Sign up alice and bob; duplicate username shows an error (Review focus 2). Logout and login work. Logged-out visit to `/` redirects to login.
  - [x] Post, edit (shows "edited"), delete. 281 chars is blocked in the UI.
  - [x] Like and unlike, including a fast double click (Review focus 4).
  - [x] Bob replies to alice's tweet; it appears in the thread and the reply count updates.
  - [x] Alice follows bob. All shows everyone newest first; Following shows only bob.
  - [x] Profile shows bio, counts, tweets; edit bio works.
  - [x] `/tweet/not-a-uuid` and `/u/nobody` show not-found (Review focus 5).
- [x] RLS checks with `mcp__supabase__execute_sql`, impersonating bob (`set local role authenticated; set local request.jwt.claims = '{"sub":"<bob-id>","role":"authenticated"}'`) inside a transaction that is rolled back:
  - [x] Update and delete on alice's tweet affect 0 rows (Review focus 1).
  - [x] Insert a tweet with `author_id = alice` fails.
  - [x] Insert a 281-char tweet and a whitespace-only tweet fail (Review focus 3).
  - [x] Update `author_id` on bob's own tweet fails (column privilege).
  - [x] As `anon`, select on every table and view is denied.

### Phase 4 results (2026-12-07)

- Browser pass with two test accounts (alice, bob) on the dev server: every item above passed.
- RLS: 20 SQL checks as bob and as anon, all as expected. `insert ... on conflict do nothing` works under the insert-only grants, so the like / follow upsert is the path that runs.
- Duplicate username shows "Username is taken". Duplicate email was not tested.
- Code review by a sub-agent found no blocking bugs or security holes. Fixed from it:
  - deleting a tweet on a thread page now redirects home server-side (`deleteTweet(id, redirectHome)`, `redirectOnDelete` prop on `TweetCard` / `TweetMenu`);
  - textarea line breaks are normalised before counting (tweets and bio);
  - `signIn` rejects an account with no profile row with a message; auth pages only redirect when a profile exists (`getViewerProfile`);
  - edit-profile dialog no longer shows a stale error on reopen.
- Font fix: `app/globals.css` had `--font-sans: var(--font-sans)` (self-reference), so pages rendered in Times New Roman. Now points at `--font-geist-sans`.
- Not fixed (minor): a failed like rolls back silently with no message; emoji-heavy tweets are capped slightly under 280.
- Test data left in the database: users alice and bob, three tweets, two likes, one follow.

## Phase 5: Security check and wrap-up (main, 5 min) — DONE

- [x] `get_advisors` (security + performance) again: no errors.
- [x] Remove unused boilerplate (`public/*.svg` from create-next-app) if nothing references it.
- [x] Report to Elias: what works, what was cut, anything failing.
- [ ] Commit, on Elias's go-ahead.

### Phase 5 results (2026-12-07)

- Security advisor: one warning, "Leaked password protection disabled" (an Auth dashboard setting, not a schema issue). Performance advisor: clean.
- Removed the five unused create-next-app SVGs from `public/`.
- Nothing from the cut list was cut.
- Open: test data (alice, bob) still in the database; README is still the create-next-app default; nothing is committed.

## Cut list if time runs short (in this order)

1. Edit profile dialog (bio stays empty)
2. Optimistic UI on like / follow (plain form submit instead)
3. Parent tweet shown above a reply on the thread page
4. "edited" marker
