
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef
} from 'react'

import api from '../api/axios'
import { useAuth } from './AuthContext'

const GymDataContext = createContext(null)

export const initialComplaints = []

export function GymDataProvider({ children }) {

  const { user } = useAuth()

  const [members, setMembers] = useState([])

  const [payments, setPayments] = useState([])

  const [attendance, setAttendance] = useState([])

  const [plans, setPlans] = useState([])

  const [trainers, setTrainers] = useState([])

  const [complaints, setComplaints] = useState([])

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')

  const [loadedUserId, setLoadedUserId] = useState(null)

  const requestId = useRef(0)

  const currentUserId = user?.id || null

  const isAdmin = user?.role === 'admin'

  // Format Date

  function formatDate(date) {

    if (!date) return ''

    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {

      return date

    }

    const value = new Date(date)

    if (Number.isNaN(value.getTime())) return ''

    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(value)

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

    return new Date(date).toLocaleTimeString('en-PK', {
      timeZone: 'Asia/Karachi',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })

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

  async function fetchAllPages(url, key) {

    const records = []

    let page = 1

    let totalPages = 1

    do {

      const res = await api.get(url, {
        params: {
          page,
          limit: 50
        }
      })

      if (!res.data.success) {

        throw new Error(
          res.data.message || `Unable to load ${key}`
        )

      }

      records.push(...(res.data[key] || []))

      totalPages = Number(res.data.totalPages || 1)

      page += 1

    } while (page <= totalPages)

    return records

  }

  // Clear Previous Account Data

  function clearData() {

    setMembers([])
    setPayments([])
    setAttendance([])
    setPlans([])
    setTrainers([])
    setComplaints([])
    setLoadedUserId(null)

  }

  // Load Backend Data

  async function refreshData() {

    const currentRequest = ++requestId.current

    setLoading(true)

    setError('')

    try {

      // Admin Data

      if (user?.role === 'admin') {

        const [
          memberRecords,
          paymentRecords,
          attendanceRecords,
          planRecords,
          trainerRecords,
          complaintRecords
        ] = await Promise.all([

          fetchAllPages('/members', 'members'),

          fetchAllPages('/payments', 'payments'),

          fetchAllPages('/attendance', 'attendance'),

          fetchAllPages('/plans/admin', 'plans'),

          fetchAllPages('/trainers/admin', 'trainers'),

          fetchAllPages('/complaints', 'complaints')

        ])

        if (currentRequest !== requestId.current) {

          return false

        }

        setMembers(
          memberRecords.map(normalizeMember)
        )

        setPayments(
          paymentRecords.map(normalizePayment)
        )

        setAttendance(
          attendanceRecords.map(normalizeAttendance)
        )

        setPlans(
          planRecords.map(normalizeItem)
        )

        setTrainers(
          trainerRecords.map(normalizeItem)
        )

        setComplaints(
          complaintRecords.map(normalizeComplaint)
        )

      } else {

        // Public Plans and Trainers

        const [
          planRecords,
          trainerRecords
        ] = await Promise.all([

          fetchAllPages('/plans', 'plans'),

          fetchAllPages('/trainers', 'trainers')

        ])

        if (currentRequest !== requestId.current) {

          return false

        }

        setMembers([])
        setPayments([])
        setAttendance([])
        setComplaints([])

        setPlans(
          planRecords.map(normalizeItem)
        )

        setTrainers(
          trainerRecords.map(normalizeItem)
        )

        // Logged-in Member's Own Complaints

        if (user?.role === 'member') {

          const complaintRecords = await fetchAllPages(
            '/complaints/my-complaints',
            'complaints'
          )

          if (currentRequest !== requestId.current) {

            return false

          }

          setComplaints(
            complaintRecords.map(normalizeComplaint)
          )

        }

      }

      if (currentRequest === requestId.current) {

        setLoadedUserId(currentUserId)

      }

      return true

    } catch (error) {

      if (currentRequest === requestId.current) {

        setError(
          error.response?.data?.message ||
          error.message ||
          'Unable to load gym data'
        )

      }

      return false

    } finally {

      if (currentRequest === requestId.current) {

        setLoading(false)

      }

    }

  }

  // Load Data After Login or Logout

  useEffect(() => {

    clearData()

    refreshData()

    return () => {

      requestId.current += 1

    }

  }, [user?.id, user?.role])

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

      const refreshed = await refreshData()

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

        await refreshData()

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

        await refreshData()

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

    if (user?.role !== 'member') {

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

        await refreshData()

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

        await refreshData()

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

  // Prevent Previous Account Data From Appearing

  const dataReady = loadedUserId === currentUserId

  const visibleComplaints =
    dataReady ? complaints : []

  // Get Member Complaints

  function getMemberComplaints(memberId) {

    if (user?.role === 'member') {

      return visibleComplaints

    }

    if (!isAdmin) return []

    return visibleComplaints.filter(
      complaint => complaint.memberId === memberId
    )

  }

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

        loading,

        error

      }}
    >

      {children}

    </GymDataContext.Provider>

  )

}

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
