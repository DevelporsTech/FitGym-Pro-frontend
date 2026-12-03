
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react'

import api, { setAuthToken } from '../api/axios'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null)

  const [membership, setMembership] = useState(null)

  const [loading, setLoading] = useState(false)

  const [refreshing, setRefreshing] = useState(false)

  const [syncError, setSyncError] = useState('')

  const [lastSynced, setLastSynced] = useState(null)

  const sessionRef = useRef(0)

  const refreshRequest = useRef(null)

  // Logout

  const logout = useCallback(() => {

    sessionRef.current += 1

    refreshRequest.current = null

    setAuthToken(null)

    setUser(null)

    setMembership(null)

    setLoading(false)

    setRefreshing(false)

    setSyncError('')

    setLastSynced(null)

  }, [])

  // Real Login

  async function login(email, password, role) {

    const session = ++sessionRef.current

    refreshRequest.current = null

    setAuthToken(null)

    setUser(null)

    setMembership(null)

    setLoading(true)

    setRefreshing(false)

    setSyncError('')

    setLastSynced(null)

    try {

      const res = await api.post('/auth/login', {

        email: email.trim().toLowerCase(),

        password

      })

      const data = res.data

      if (session !== sessionRef.current) {

        throw new Error('Login cancelled')

      }

      if (!data.success || !data.token || !data.user) {

        throw new Error('Login failed')

      }

      if (data.user.role !== role) {

        throw new Error(
          `Please select the ${data.user.role} login option`
        )

      }

      // Save Authentication Token

      setAuthToken(data.token)

      // Fetch Real Profile

      const profileRes = await api.get('/auth/me')

      const profileData = profileRes.data

      if (session !== sessionRef.current) {

        throw new Error('Login cancelled')

      }

      if (!profileData.success || !profileData.user) {

        throw new Error('Unable to load your profile')

      }

      setUser(profileData.user)

      setMembership(profileData.membership || null)

      setLastSynced(new Date().toISOString())

      return profileData.user

    } catch (error) {

      if (session === sessionRef.current) {

        logout()

      }

      throw error

    } finally {

      if (session === sessionRef.current) {

        setLoading(false)

      }

    }

  }

  // Refresh Real Member Profile

  const refreshProfile = useCallback(async () => {

    if (!user?.id) {

      return null

    }

    if (refreshRequest.current) {

      return refreshRequest.current

    }

    const session = sessionRef.current

    setRefreshing(true)

    setSyncError('')

    const request = (async () => {

      try {

        const res = await api.get('/auth/me')

        if (session !== sessionRef.current) {

          return null

        }

        if (!res.data.success || !res.data.user) {

          throw new Error('Unable to load your profile')

        }

        // Update User Information

        setUser(res.data.user)

        // Update Membership Information

        setMembership(res.data.membership || null)

        setLastSynced(new Date().toISOString())

        return res.data

      } catch (error) {

        if (session === sessionRef.current) {

          if (error.response?.status === 401) {

            logout()

          } else {

            setSyncError(
              error.response?.data?.message ||
              error.message ||
              'Unable to synchronize profile'
            )

          }

        }

        throw error

      } finally {

        if (session === sessionRef.current) {

          refreshRequest.current = null

          setRefreshing(false)

        }

      }

    })()

    refreshRequest.current = request

    return request

  }, [user?.id, logout])

  // Automatic Membership Synchronization

  useEffect(() => {

    if (!user || user.role !== 'member') {

      return

    }

    function synchronizeProfile() {

      if (document.visibilityState !== 'visible') {

        return

      }

      refreshProfile().catch(error => {

        console.error(
          'Profile synchronization failed:',
          error.message
        )

      })

    }

    // Refresh Every 15 Seconds

    const interval = setInterval(
      synchronizeProfile,
      15000
    )

    // Refresh When Window Receives Focus

    window.addEventListener(
      'focus',
      synchronizeProfile
    )

    // Refresh When Browser Tab Becomes Visible

    document.addEventListener(
      'visibilitychange',
      synchronizeProfile
    )

    // Refresh When Internet Reconnects

    window.addEventListener(
      'online',
      synchronizeProfile
    )

    // Cleanup

    return () => {

      clearInterval(interval)

      window.removeEventListener(
        'focus',
        synchronizeProfile
      )

      document.removeEventListener(
        'visibilitychange',
        synchronizeProfile
      )

      window.removeEventListener(
        'online',
        synchronizeProfile
      )

    }

  }, [user?.id, user?.role, refreshProfile])

  return (

    <AuthContext.Provider

      value={{

        user,

        membership,

        loading,

        refreshing,

        syncError,

        lastSynced,

        login,

        logout,

        refreshProfile,

        isAuthenticated: Boolean(user)

      }}

    >

      {children}

    </AuthContext.Provider>

  )

}

export function useAuth() {

  const context = useContext(AuthContext)

  if (!context) {

    throw new Error(
      'useAuth must be used inside AuthProvider'
    )

  }

  return context

}
