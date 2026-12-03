
import {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react'

import { useAuth } from './AuthContext'

import api from '../api/axios'

function useMemberData() {

  const {
    user,
    membership,
    refreshProfile
  } = useAuth()

  const [memberPayments, setMemberPayments] = useState([])

  const [memberAttendance, setMemberAttendance] = useState([])

  const [trainers, setTrainers] = useState([])

  const [totalVisits, setTotalVisits] = useState(0)

  const [loading, setLoading] = useState(true)

  const [refreshing, setRefreshing] = useState(false)

  const [error, setError] = useState('')

  const [syncError, setSyncError] = useState('')

  const [lastSynced, setLastSynced] = useState(null)

  const [loadedUserId, setLoadedUserId] = useState(null)

  const requestRef = useRef(null)

  const sessionRef = useRef(0)

  const userId = user?.id

  const userRole = user?.role

  // Real Membership Plan

  const memberPlan = membership?.plan || null

  // Real Member Information

  const member = user && membership ? {

    id: membership._id,

    name: user.name,

    email: user.email,

    phone: membership.phone || '',

    plan: memberPlan?.name || 'No Plan',

    joining: membership.joining,

    expiry: membership.expiry,

    status: membership.status

  } : null

  // Format Pakistan Time

  function formatTime(date) {

    if (!date) return '-'

    const value = new Date(date)

    if (Number.isNaN(value.getTime())) {

      return '-'

    }

    return value.toLocaleTimeString('en-PK', {

      timeZone: 'Asia/Karachi',

      hour: '2-digit',

      minute: '2-digit',

      hour12: true

    })

  }

  // Fetch Complete Attendance History

  async function fetchAttendance() {

    let page = 1

    let totalPages = 1

    let visits = 0

    const records = []

    do {

      const res = await api.get(
        '/attendance/my-attendance',
        {
          params: {
            page,
            limit: 50
          }
        }
      )

      if (!res.data.success) {

        throw new Error(
          res.data.message ||
          'Unable to load attendance'
        )

      }

      records.push(
        ...(res.data.attendance || [])
      )

      totalPages = Number(
        res.data.totalPages || 1
      )

      visits = Number(
        res.data.totalVisits || 0
      )

      page += 1

    } while (page <= totalPages)

    return {

      attendance: records,

      totalVisits: visits

    }

  }

  // Refresh Member Dashboard Data

  const refreshMemberData = useCallback(async (
    initialLoad = false
  ) => {

    if (!userId || userRole !== 'member') {

      return false

    }

    // Prevent Duplicate Requests

    if (requestRef.current) {

      return requestRef.current

    }

    const session = sessionRef.current

    if (initialLoad) {

      setLoading(true)

    } else {

      setRefreshing(true)

    }

    setSyncError('')

    const request = (async () => {

      try {

        const results = await Promise.allSettled([

          api.get('/payments/my-payments'),

          fetchAttendance(),

          api.get('/trainers')

        ])

        if (session !== sessionRef.current) {

          return false

        }

        const [
          paymentResult,
          attendanceResult,
          trainerResult
        ] = results

        const errors = []

        // Real Payment Records

        if (
          paymentResult.status === 'fulfilled' &&
          paymentResult.value.data.success
        ) {

          setMemberPayments(

            (paymentResult.value.data.payments || [])
              .map(payment => ({

                ...payment,

                id: payment._id || payment.id

              }))

          )

        } else {

          errors.push('Payments')

        }

        // Real Attendance Records

        if (attendanceResult.status === 'fulfilled') {

          setMemberAttendance(

            attendanceResult.value.attendance.map(
              record => ({

                ...record,

                id: record._id || record.id,

                checkIn: formatTime(record.checkIn),

                checkOut: formatTime(record.checkOut)

              })
            )

          )

          setTotalVisits(
            attendanceResult.value.totalVisits
          )

        } else {

          errors.push('Attendance')

        }

        // Real Trainers

        if (
          trainerResult.status === 'fulfilled' &&
          trainerResult.value.data.success
        ) {

          setTrainers(

            (trainerResult.value.data.trainers || [])
              .map(trainer => ({

                ...trainer,

                id: trainer._id || trainer.id

              }))

          )

        } else {

          errors.push('Trainers')

        }

        setLoadedUserId(userId)

        // Handle Failed Requests

        if (errors.length > 0) {

          const message =
            `Unable to refresh: ${errors.join(', ')}`

          setSyncError(message)

          if (errors.length === results.length) {

            if (initialLoad) {

              setError(message)

            }

            return false

          }

        }

        setError('')

        if (errors.length === 0) {

          setLastSynced(
            new Date().toISOString()
          )

        }

        return errors.length === 0

      } catch (error) {

        if (session === sessionRef.current) {

          const message =
            error.response?.data?.message ||
            error.message ||
            'Unable to load member dashboard data'

          setSyncError(message)

          if (initialLoad) {

            setError(message)

          }

        }

        return false

      } finally {

        if (session === sessionRef.current) {

          requestRef.current = null

          setLoading(false)

          setRefreshing(false)

        }

      }

    })()

    requestRef.current = request

    return request

  }, [userId, userRole])

  // Automatic Dashboard Synchronization

  useEffect(() => {

    sessionRef.current += 1

    requestRef.current = null

    setMemberPayments([])

    setMemberAttendance([])

    setTrainers([])

    setTotalVisits(0)

    setError('')

    setSyncError('')

    setLastSynced(null)

    setLoadedUserId(null)

    setRefreshing(false)

    if (!userId || userRole !== 'member') {

      setLoading(false)

      return

    }

    // Initial Data Load

    refreshMemberData(true)

    function synchronizeData() {

      if (document.visibilityState !== 'visible') {

        return

      }

      refreshMemberData()

    }

    // Refresh Every 15 Seconds

    const interval = setInterval(
      synchronizeData,
      15000
    )

    // Refresh When Window Receives Focus

    window.addEventListener(
      'focus',
      synchronizeData
    )

    // Refresh When Browser Tab Becomes Visible

    document.addEventListener(
      'visibilitychange',
      synchronizeData
    )

    // Refresh When Internet Reconnects

    window.addEventListener(
      'online',
      synchronizeData
    )

    // Cleanup

    return () => {

      sessionRef.current += 1

      requestRef.current = null

      clearInterval(interval)

      window.removeEventListener(
        'focus',
        synchronizeData
      )

      document.removeEventListener(
        'visibilitychange',
        synchronizeData
      )

      window.removeEventListener(
        'online',
        synchronizeData
      )

    }

  }, [
    userId,
    userRole,
    refreshMemberData
  ])

  // Manual Refresh

  async function refreshAll() {

    const results = await Promise.allSettled([

      refreshProfile(),

      refreshMemberData()

    ])

    return results.every(
      result =>
        result.status === 'fulfilled' &&
        Boolean(result.value)
    )

  }

  // Prevent Previous Account Data From Appearing

  const dataReady =
    Boolean(userId) &&
    userRole === 'member' &&
    loadedUserId === userId

  const visiblePayments =
    dataReady ? memberPayments : []

  const visibleAttendance =
    dataReady ? memberAttendance : []

  const visibleTrainers =
    dataReady ? trainers : []

  // Total Paid Amount

  const totalPaid = visiblePayments

    .filter(payment => payment.status === 'Paid')

    .reduce(

      (total, payment) =>
        total + Number(payment.amount || 0),

      0

    )

  // Pending Payment Amount

  const pendingAmount = visiblePayments

    .filter(payment => payment.status === 'Pending')

    .reduce(

      (total, payment) =>
        total + Number(payment.amount || 0),

      0

    )

  // Calculate Remaining Membership Days

  const expiryTime = member?.expiry

    ? new Date(member.expiry).getTime()

    : 0

  const daysRemaining =
    member?.status === 'Active' &&
    Number.isFinite(expiryTime)

      ? Math.max(

          0,

          Math.ceil(
            (expiryTime - Date.now()) / 86400000
          )

        )

      : 0

  // Real Membership Status

  const membershipStatus =

    member?.status === 'Active' &&
    expiryTime <= Date.now()

      ? 'Expired'

      : member?.status || 'Pending'

  return {

    member,

    memberPlan,

    memberPayments: visiblePayments,

    memberAttendance: visibleAttendance,

    trainers: visibleTrainers,

    totalPaid,

    pendingAmount,

    daysRemaining,

    membershipStatus,

    totalVisits: dataReady ? totalVisits : 0,

    loading,

    refreshing,

    error,

    syncError,

    lastSynced,

    refreshMemberData,

    refreshAll

  }

}

export default useMemberData
