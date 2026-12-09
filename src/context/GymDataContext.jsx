
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react'

import api from '../api/axios'
import { useAuth } from './AuthContext'

const GymDataContext = createContext(null)

export const initialComplaints = []

// Reusable Date Formatters

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Karachi',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
})

const timeFormatter = new Intl.DateTimeFormat('en-PK', {
  timeZone: 'Asia/Karachi',
  hour: '2-digit',
  minute: '2-digit',
  hour12: true
})

// Format Date

function formatDate(date) {

  if (!date) return ''

  if (
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {

    return date

  }

  const value = new Date(date)

  if (Number.isNaN(value.getTime())) return ''

  const parts = dateFormatter.formatToParts(value)

  const year = parts.find(
    part => part.type === 'year'
  ).value

  const month = parts.find(
    part => part.type === 'month'
  ).value

  const day = parts.find(
    part => part.type === 'day'
  ).value

  return `${year}-${month}-${day}`

}

// Format Time

function formatTime(date) {

  if (!date) return ''

  const value = new Date(date)

  if (Number.isNaN(value.getTime())) return ''

  return timeFormatter.format(value)

}

// Normalize MongoDB IDs

function normalizeItem(item) {

  return {
    ...item,
    id: item._id || item.id
  }

}

// Normalize Member

function normalizeMember(member) {

  return {
    ...member,

    id: member._id || member.id,

    planId: member.plan?._id || member.plan,

    plan:
      typeof member.plan === 'object'
        ? member.plan?.name || 'No Plan'
        : member.plan || 'No Plan',

    joining: formatDate(member.joining),

    expiry: formatDate(member.expiry),

    status:
      member.status === 'Active' &&
      member.expiry &&
      new Date(member.expiry).getTime() <= Date.now()
        ? 'Expired'
        : member.status
  }

}

// Normalize Payment

function normalizePayment(payment) {

  return {
    ...payment,

    id: payment._id || payment.id,

    date: formatDate(payment.date)
  }

}

// Normalize Attendance

function normalizeAttendance(record) {

  return {
    ...record,

    id: record._id || record.id,

    date: formatDate(record.date),

    checkIn: formatTime(record.checkIn),

    checkOut: formatTime(record.checkOut)
  }

}

// Normalize Complaint

function normalizeComplaint(complaint) {

  return {
    ...complaint,

    id: complaint._id || complaint.id,

    date: formatDate(complaint.date),

    updatedAt: complaint.updatedAt || ''
  }

}

// Fetch All Pages From Backend

async function fetchAllPages(url, key, signal) {

  const records = []

  let page = 1

  let totalPages = 1

  do {

    const res = await api.get(url, {

      signal,

      params: {
        page,
        limit: 50
      }

    })

    if (!res.data?.success) {

      throw new Error(
        res.data?.message || `Unable to load ${key}`
      )

    }

    if (!Array.isArray(res.data[key])) {

      throw new Error(`Invalid ${key} response`)

    }

    records.push(...res.data[key])

    totalPages = Number(
      res.data.totalPages ?? 1
    )

    if (
      !Number.isSafeInteger(totalPages) ||
      totalPages < 0 ||
      totalPages > 100000
    ) {

      throw new Error('Invalid pagination response')

    }

    page += 1

  } while (page <= totalPages)

  return records

}

// Gym Data Provider

export function GymDataProvider({ children }) {

  const { user } = useAuth()

  const currentUserId =
    user?.id || user?._id || null

  const role = user?.role || 'guest'

  const isAdmin = role === 'admin'

  const sessionKey = currentUserId
    ? `${currentUserId}:${role}`
    : 'guest'

  // State

  const [members, setMembers] = useState([])

  const [payments, setPayments] = useState([])

  const [attendance, setAttendance] = useState([])

  const [plans, setPlans] = useState([])

  const [trainers, setTrainers] = useState([])

  const [complaints, setComplaints] = useState([])

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [errors, setErrors] = useState({})

  const [loadingSections, setLoadingSections] =
    useState({})

  const [loadedSession, setLoadedSession] =
    useState(null)

  // Request Protection

  const requestId = useRef(0)

  const activeRequest = useRef(null)

  const abortRef = useRef(null)

  const sessionRef = useRef(null)

  // Clear Previous Account Data

  const clearData = useCallback(() => {

    setMembers([])

    setPayments([])

    setAttendance([])

    setPlans([])

    setTrainers([])

    setComplaints([])

    setErrors({})

    setError('')

    setLoadingSections({})

    setLoadedSession(null)

  }, [])

  // Load Backend Data

  const refreshData = useCallback(
    async (options = {}) => {

      const force = options?.force === true

      if (sessionRef.current !== sessionKey) {

        return false

      }

      // Reuse Existing Request

      if (
        activeRequest.current &&
        !force
      ) {

        return activeRequest.current

      }

      // Cancel Previous Request

      abortRef.current?.abort()

      const controller = new AbortController()

      abortRef.current = controller

      const currentRequest = ++requestId.current

      const isCurrentRequest = () =>

        !controller.signal.aborted &&

        currentRequest === requestId.current &&

        sessionRef.current === sessionKey

      setLoading(true)

      setError('')

      setErrors({})

      setLoadedSession(sessionKey)

      // Configure Required Endpoints

      const tasks = isAdmin
        ? [

          {
            key: 'members',
            url: '/members',
            setter: setMembers,
            normalize: normalizeMember
          },

          {
            key: 'payments',
            url: '/payments',
            setter: setPayments,
            normalize: normalizePayment
          },

          {
            key: 'attendance',
            url: '/attendance',
            setter: setAttendance,
            normalize: normalizeAttendance
          },

          {
            key: 'plans',
            url: '/plans/admin',
            setter: setPlans,
            normalize: normalizeItem
          },

          {
            key: 'trainers',
            url: '/trainers/admin',
            setter: setTrainers,
            normalize: normalizeItem
          },

          {
            key: 'complaints',
            url: '/complaints',
            setter: setComplaints,
            normalize: normalizeComplaint
          }

        ]
        : [

          {
            key: 'plans',
            url: '/plans',
            setter: setPlans,
            normalize: normalizeItem
          },

          {
            key: 'trainers',
            url: '/trainers',
            setter: setTrainers,
            normalize: normalizeItem
          }

        ]

      // Member's Own Complaints

      if (role === 'member') {

        tasks.push({

          key: 'complaints',

          url: '/complaints/my-complaints',

          setter: setComplaints,

          normalize: normalizeComplaint

        })

      }

      const pendingSections = {}

      for (const task of tasks) {

        pendingSections[task.key] = true

      }

      setLoadingSections(pendingSections)

      // Load Each Section Independently

      async function loadSection(task) {

        try {

          const records = await fetchAllPages(

            task.url,

            task.key,

            controller.signal

          )

          if (!isCurrentRequest()) {

            return false

          }

          task.setter(
            records.map(task.normalize)
          )

          return true

        } catch (error) {

          if (!isCurrentRequest()) {

            return false

          }

          const message =

            error.response?.data?.message ||

            error.message ||

            `Unable to load ${task.key}`

          setErrors(previous => ({

            ...previous,

            [task.key]: message

          }))

          return false

        } finally {

          if (isCurrentRequest()) {

            setLoadingSections(previous => ({

              ...previous,

              [task.key]: false

            }))

          }

        }

      }

      // Parallel Data Loading

      const operation = (async () => {

        try {

          const results = await Promise.allSettled(

            tasks.map(loadSection)

          )

          if (!isCurrentRequest()) {

            return false

          }

          const failedSections = tasks.filter(

            (_, index) =>

              results[index].status === 'rejected' ||

              results[index].value !== true

          )

          if (failedSections.length > 0) {

            setError(

              `Unable to load: ${failedSections
                .map(task => task.key)
                .join(', ')}`

            )

          }

          return failedSections.length === 0

        } finally {

          if (isCurrentRequest()) {

            setLoading(false)

            activeRequest.current = null

            abortRef.current = null

          }

        }

      })()

      activeRequest.current = operation

      return operation

    },

    [sessionKey, isAdmin, role]

  )

  // Load Data After Login or Logout

  useEffect(() => {

    sessionRef.current = sessionKey

    clearData()

    refreshData()

    return () => {

      requestId.current += 1

      abortRef.current?.abort()

      abortRef.current = null

      activeRequest.current = null

      sessionRef.current = null

    }

  }, [sessionKey, clearData, refreshData])

  // Approve Payment

  async function approvePayment(paymentId) {

    if (!isAdmin) {

      return {

        success: false,

        message: 'Admin access required.'

      }

    }

    try {

      const res = await api.patch(

        `/payments/${paymentId}/approve`

      )

      if (!res.data.success) {

        return res.data

      }

      const refreshed = await refreshData({
        force: true
      })

      return {

        ...res.data,

        refreshed,

        message: refreshed

          ? 'Payment approved and membership activated successfully.'

          : 'Payment approved. Please refresh the admin data.'

      }

    } catch (error) {

      return {

        success: false,

        message:

          error.response?.data?.message ||

          'Unable to approve payment.'

      }

    }

  }

  // Reject Payment

  async function rejectPayment(paymentId, reason) {

    if (!isAdmin) {

      return {

        success: false,

        message: 'Admin access required.'

      }

    }

    try {

      const res = await api.patch(

        `/payments/${paymentId}/reject`,

        {
          reason
        }

      )

      if (res.data.success) {

        await refreshData({
          force: true
        })

      }

      return res.data

    } catch (error) {

      return {

        success: false,

        message:

          error.response?.data?.message ||

          'Unable to reject payment.'

      }

    }

  }

  // Submit Membership Payment

  async function submitPayment(paymentData) {

    if (!user) {

      return {

        success: false,

        message: 'Please login first.'

      }

    }

    try {

      const body = {

        planId: paymentData.planId,

        method: paymentData.method,

        transactionReference:

          paymentData.transactionReference || ''

      }

      if (isAdmin) {

        body.memberId = paymentData.memberId

      }

      const res = await api.post(

        '/payments',

        body

      )

      if (res.data.success) {

        await refreshData({
          force: true
        })

      }

      return res.data

    } catch (error) {

      return {

        success: false,

        message:

          error.response?.data?.message ||

          'Unable to submit payment.'

      }

    }

  }

  // Submit Complaint

  async function submitComplaint(complaintData) {

    if (role !== 'member') {

      return {

        success: false,

        message: 'Member access required.'

      }

    }

    try {

      const res = await api.post(

        '/complaints',

        {

          subject: complaintData.subject,

          description: complaintData.description,

          category: complaintData.category,

          priority: complaintData.priority

        }

      )

      if (res.data.success) {

        await refreshData({
          force: true
        })

      }

      return res.data

    } catch (error) {

      return {

        success: false,

        message:

          error.response?.data?.message ||

          'Unable to submit complaint.'

      }

    }

  }

  // Update Complaint

  async function updateComplaint(

    complaintId,

    status,

    response

  ) {

    if (!isAdmin) {

      return {

        success: false,

        message: 'Admin access required.'

      }

    }

    try {

      const res = await api.patch(

        `/complaints/${complaintId}`,

        {

          status,

          response

        }

      )

      if (res.data.success) {

        await refreshData({
          force: true
        })

      }

      return res.data

    } catch (error) {

      return {

        success: false,

        message:

          error.response?.data?.message ||

          'Unable to update complaint.'

      }

    }

  }

  // Protect Previous Account Data

  const dataReady =
    loadedSession === sessionKey

  const visibleComplaints =
    dataReady ? complaints : []

  // Get Member Complaints

  function getMemberComplaints(memberId) {

    if (role === 'member') {

      return visibleComplaints

    }

    if (!isAdmin) return []

    return visibleComplaints.filter(

      complaint =>

        complaint.memberId === memberId

    )

  }

  // Context Provider

  return (

    <GymDataContext.Provider

      value={{

        members:

          isAdmin && dataReady ? members : [],

        setMembers,

        payments:

          isAdmin && dataReady ? payments : [],

        setPayments,

        attendance:

          isAdmin && dataReady ? attendance : [],

        setAttendance,

        plans:

          dataReady ? plans : [],

        setPlans,

        trainers:

          dataReady ? trainers : [],

        setTrainers,

        complaints: visibleComplaints,

        submitComplaint,

        updateComplaint,

        getMemberComplaints,

        approvePayment,

        rejectPayment,

        submitPayment,

        refreshData,

        loading: !dataReady || loading,

        error: dataReady ? error : '',

        errors: dataReady ? errors : {},

        loadingSections:

          dataReady ? loadingSections : {},

        plansLoading:

          !dataReady ||
          Boolean(loadingSections.plans),

        trainersLoading:

          !dataReady ||
          Boolean(loadingSections.trainers),

        plansError:

          dataReady ? errors.plans || '' : '',

        trainersError:

          dataReady ? errors.trainers || '' : ''

      }}

    >

      {children}

    </GymDataContext.Provider>

  )

}

// Custom Hook

export function useGymData() {

  const context = useContext(GymDataContext)

  if (!context) {

    throw new Error(

      'useGymData must be used inside GymDataProvider'

    )

  }

  return context

}

export default GymDataContext
