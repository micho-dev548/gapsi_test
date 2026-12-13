import { createContext } from 'react'
import type { User } from '../types'

export type AuthStatus = 'anonymous' | 'authenticating' | 'authenticated'

export type AuthValue = {
  user: User | null
  status: AuthStatus
  notice: string | null
  signIn: (credential: string) => Promise<void>
  signOut: (notice?: string) => void
}

export const AuthContext = createContext<AuthValue | null>(null)
