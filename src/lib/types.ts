export type UserStatus = 'active' | 'archived'

export interface Profile {
  id: number
  auth_id: string | null
  name: string
  email: string
  role: number
  status: UserStatus
  created_at: string
}

export interface Bar {
  id: number
  name: string
  price: number
}

export interface Session {
  id: number
  date: string // YYYY-MM-DD
  time: string
  bar_id: number
}

export interface Attendee {
  id: number
  payment_session_id: number
  user_id: number
}

export interface Payment {
  id: number
  payment_session_id: number
  user_id: number
  count: number
}
