import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabase'
import type { Session } from '@supabase/supabase-js'
//this AUth is boring
type Profile = {
  id: string
  farmId: string
  name: string
  role: 'owner' | 'manager' | 'staff'
  avatarUrl?: string
  nationalId?: string
  phoneNumber?: string
  workerNumber?: string
}

type AuthContextType = {
  session: Session | null
  profile: Profile | null
  loading: boolean
  isRecovering: boolean
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [isRecovering, setIsRecovering] = useState(false)

  useEffect(() => {
    // 1. Check active session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) {
        fetchProfile(session.user.id)
      } else {
        setLoading(false)
      }
    })

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session)
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecovering(true) 
      }
      if (session) {
        fetchProfile(session.user.id)
      } else {
        setProfile(null)
        setLoading(false)
        setIsRecovering(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, farm_id, name, role, avatar_url, national_id, phone_number, worker_number')
        .eq('id', userId)
        .single()

      if (error) {
        console.error("❌ ERROR FETCHING PROFILE:", error.message)
        // If the profile is missing (e.g. right after a password reset), we still need to stop loading
      } else if (data) {
        setProfile({
          id: data.id,
          farmId: data.farm_id,
          name: data.name,
          role: data.role,
          avatarUrl: data.avatar_url,
          nationalId: data.national_id,
          phoneNumber: data.phone_number,
          workerNumber: data.worker_number
        })
      }
    } catch (err) {
      console.error("❌ CRITICAL PROFILE ERROR:", err)
    } finally {
      // THIS IS THE MOST IMPORTANT LINE. It guarantees the app stops loading.
      setLoading(false)
    }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider value={{ session, profile, loading, isRecovering, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}