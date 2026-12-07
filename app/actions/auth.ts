'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/server'
import {
  DISPLAY_NAME_MAX,
  USERNAME_PATTERN,
  type ActionResult,
} from '@/lib/types'

const PASSWORD_MIN = 8

function field(formData: FormData, name: string): string {
  const value = formData.get(name)
  return typeof value === 'string' ? value : ''
}

function signUpErrorMessage(message: string, code?: string): string {
  // The profile trigger fails on a duplicate username and rolls back the auth user.
  if (/database error saving new user/i.test(message)) return 'Username is taken'
  if (code === 'user_already_exists' || /already registered/i.test(message)) {
    return 'An account with this email already exists'
  }
  if (code === 'weak_password') return 'Password is too weak'
  if (code === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(message)) {
    return 'Enter a valid email address'
  }
  if (code === 'over_request_rate_limit' || code === 'over_email_send_rate_limit') {
    return 'Too many attempts. Try again in a moment.'
  }
  return 'Could not create the account. Please try again.'
}

export async function signUp(
  prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const email = field(formData, 'email').trim()
  const password = field(formData, 'password')
  const username = field(formData, 'username').trim().toLowerCase()
  const displayName = field(formData, 'display_name').trim()

  if (!email) return { error: 'Email is required' }
  if (!USERNAME_PATTERN.test(username)) {
    return {
      error: 'Username must be 3-20 characters: lowercase letters, numbers or underscores',
    }
  }
  if (displayName.length < 1 || displayName.length > DISPLAY_NAME_MAX) {
    return { error: `Display name must be 1-${DISPLAY_NAME_MAX} characters` }
  }
  if (password.length < PASSWORD_MIN) {
    return { error: `Password must be at least ${PASSWORD_MIN} characters` }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { username, display_name: displayName } },
  })

  if (error) return { error: signUpErrorMessage(error.message, error.code) }
  if (!data.session) {
    // Only happens if email confirmation is switched back on in the dashboard.
    return { error: 'Account created, but it needs email confirmation before you can log in' }
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signIn(
  prev: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const email = field(formData, 'email').trim()
  const password = field(formData, 'password')

  if (!email || !password) return { error: 'Invalid email or password' }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error || !data.user) return { error: 'Invalid email or password' }

  // Every page needs a profile row; without one the user would bounce back here silently.
  const { data: profile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', data.user.id)
    .maybeSingle()
  if (!profile) {
    await supabase.auth.signOut()
    return { error: 'This account has no profile. Please sign up again.' }
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signOut(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()

  revalidatePath('/', 'layout')
  redirect('/auth/login')
}
