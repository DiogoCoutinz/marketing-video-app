// src/lib/auth-actions.ts

'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from './supabase/server'


export async function login(formData: FormData) {
  console.log('🔐 LOGIN ACTION: Starting login process')
  const supabase = await createClient()

  // type-casting here for convenience
  // in practice, you should validate your inputs
  const data = {
    email: formData.get('email') as string,
    password: formData.get('password') as string,
  }

  console.log('🔐 LOGIN ACTION: Attempting login with email:', data.email)
  console.log('🔐 LOGIN ACTION: Password length:', data.password?.length || 0)

  const { data: authData, error } = await supabase.auth.signInWithPassword(data)

  console.log('🔐 LOGIN ACTION: Auth response:', { 
    user: !!authData.user, 
    session: !!authData.session,
    error: error?.message 
  })

  if (error) {
    console.error('🔐 LOGIN ACTION: Login failed:', error)
    throw new Error(error.message)
  }

  console.log('🔐 LOGIN ACTION: Login successful, redirecting to /')
  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  // type-casting here for convenience
  // in practice, you should validate your inputs
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const firstName = formData.get('firstName') as string
  const lastName = formData.get('lastName') as string

  // Sign up the user
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  })

  if (authError) {
    throw new Error(authError.message)
  }

  // If user was created successfully, create their profile
  if (authData.user) {
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        first_name: firstName,
        last_name: lastName,
      })

    if (profileError) {
      console.error('Profile creation error:', profileError)
      // Note: User is still created in auth, but profile creation failed
      // You might want to handle this case differently
    }
  }

  // If user is immediately confirmed (no email verification), redirect to dashboard
  if (authData.user && !authData.user.email_confirmed_at) {
    // User needs email confirmation
    revalidatePath('/', 'layout')
    redirect('/auth/login?message=Account created successfully! Please sign in.')
  } else {
    // User is immediately confirmed, redirect to dashboard
    revalidatePath('/', 'layout')
    redirect('/')
  }
}

export async function logout() {
  const supabase = await createClient()

  const { error } = await supabase.auth.signOut()

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/', 'layout')
  redirect('/auth/login')
}

export async function getUser() {
  const supabase = await createClient()
  
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return user
}

export async function getUserProfile() {
  const supabase = await createClient()
  
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('Error fetching profile:', error)
    return null
  }

  return { user, profile }
}

export async function updateUserProfile(formData: FormData) {
  const supabase = await createClient()
  
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error('User not authenticated')
  }

  const firstName = formData.get('firstName') as string
  const lastName = formData.get('lastName') as string

  const { error } = await supabase
    .from('profiles')
    .update({
      first_name: firstName,
      last_name: lastName,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/', 'layout')
  return { success: true }
}

export async function forgotPassword(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/reset-password`,
  })

  if (error) {
    throw new Error(error.message)
  }

  redirect('/auth/login?message=Check your email for password reset instructions')
}

export async function resetPassword(formData: FormData) {
  const supabase = await createClient()

  const data = {
    password: formData.get('password') as string,
  }

  const { error } = await supabase.auth.updateUser(data)

  if (error) {
    throw new Error(error.message)
  }

  revalidatePath('/', 'layout')
  redirect('/auth/login?message=Password updated successfully')
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const supabase = await createClient()

  // First verify current password by attempting to sign in
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) {
    throw new Error('User not found')
  }

  const { error: verifyError } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: currentPassword
  })

  if (verifyError) {
    throw new Error('Current password is incorrect')
  }

  // Update to new password
  const { error } = await supabase.auth.updateUser({
    password: newPassword
  })

  if (error) {
    throw new Error(error.message)
  }

  return { success: true }
}
