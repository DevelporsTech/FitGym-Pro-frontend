
import { useEffect, useRef, useState } from 'react'

import { useGymData } from './GymDataContext'
import { useAuth } from './AuthContext'
import useMemberData from './useMemberData'
import api from '../api/axios'

// ==============================
// HELPER FUNCTIONS
// ==============================

function formatMoney(amount) {

  return 'Rs. ' + Number(amount || 0).toLocaleString('en-PK')

}

function getId(record) {

  return record._id || record.id

}

function getExpiryTime(expiry) {

  if (!expiry) return NaN

  if (/^\d{4}-\d{2}-\d{2}$/.test(expiry)) {

    return new Date(
      `${expiry}T23:59:59+05:00`
    ).getTime()

  }

  return new Date(expiry).getTime()

}

function sortNotifications(notifications) {

  const priority = {
    danger: 0,
    warning: 1,
    info: 2,
    success: 2
  }

  return notifications.sort(
    (a, b) =>
      (priority[a.type] ?? 3) -
      (priority[b.type] ?? 3)
  )

}

// ==============================
// ADMIN NOTIFICATIONS
// ==============================

export function useAdminNotifications() {

  const { user } = useAuth()

  const {
    members,
    payments,
    complaints,
    refreshData
  } = useGymData()

  const refreshRef = useRef(refreshData)

  useEffect(() => {

    refreshRef.current = refreshData

  }, [refreshData])

  // Automatic Synchronization

  useEffect(() => {

    if (user?.role !== 'admin') return

    let active = true
    let busy = false

    async function refresh() {

      if (
        !active ||
        busy ||
        document.visibilityState !== 'visible'
      ) return

      busy = true

      try {

        await refreshRef.current()

      } catch (error) {

        console.error(
          'Unable to refresh notifications',
          error
        )

      } finally {

        busy = false

      }

    }

    const interval = setInterval(refresh, 30000)

    window.addEventListener('focus', refresh)

    window.addEventListener('online', refresh)

    document.addEventListener(
      'visibilitychange',
      refresh
    )

    return () => {

      active = false

      clearInterval(interval)

      window.removeEventListener('focus', refresh)

      window.removeEventListener('online', refresh)

      document.removeEventListener(
        'visibilitychange',
        refresh
      )

    }

  }, [user?.id, user?.role])

  const notifications = []

  if (user?.role !== 'admin') return notifications

  const now = Date.now()

  // ==============================
  // COMPLAINT NOTIFICATIONS
  // ==============================

  complaints.forEach(complaint => {

    if (complaint.status === 'Pending') {

      notifications.push({

        id: `complaint-${getId(complaint)}`,

        title: 'New Member Complaint',

        message:
          `${complaint.memberName} submitted a complaint: ${complaint.subject}`,

        type: complaint.priority === 'High'
          ? 'danger'
          : 'warning',

        page: 'complaints'

      })

    }

  })

  // ==============================
  // MEMBERSHIP NOTIFICATIONS
  // ==============================

  members.forEach(member => {

    const memberId = getId(member)

    // Pending Membership Registration

    if (member.status === 'Pending') {

      notifications.push({

        id: `registration-${memberId}`,

        title: 'Pending Membership Registration',

        message:
          `${member.name} has a membership awaiting activation.`,

        type: 'info',

        page: 'members'

      })

      return

    }

    const expiry = getExpiryTime(member.expiry)

    const validExpiry = Number.isFinite(expiry)

    const daysRemaining = validExpiry
      ? Math.ceil(
          (expiry - now) / 86400000
        )
      : null

    // Expired Membership

    if (
      member.status === 'Expired' ||
      (
        member.status === 'Active' &&
        validExpiry &&
        expiry <= now
      )
    ) {

      notifications.push({

        id: `expired-${memberId}-${member.expiry}`,

        title: 'Membership Expired',

        message:
          `${member.name}'s membership has expired.`,

        type: 'danger',

        page: 'members'

      })

    }

    // Upcoming Membership Expiry

    else if (
      member.status === 'Active' &&
      validExpiry &&
      daysRemaining <= 7 &&
      daysRemaining > 0
    ) {

      notifications.push({

        id: `expiry-${memberId}-${member.expiry}`,

        title: 'Membership Expiring Soon',

        message:
          `${member.name}'s membership expires in ${daysRemaining} day(s).`,

        type: 'warning',

        page: 'members'

      })

    }

  })

  // ==============================
  // PAYMENT NOTIFICATIONS
  // ==============================

  payments.forEach(payment => {

    if (payment.status !== 'Pending') return

    const isRenewal = payment.type === 'Renewal'

    notifications.push({

      id: `payment-${getId(payment)}`,

      title: isRenewal
        ? 'New Renewal Request'
        : 'Pending Payment Request',

      message: isRenewal
        ? `${payment.memberName} requested renewal of the ${payment.requestedPlan} plan.`
        : `${payment.memberName} has a pending payment of ${formatMoney(payment.amount)}.`,

      type: isRenewal
        ? 'info'
        : 'warning',

      page: 'payments'

    })

  })

  return sortNotifications(notifications)

}

// ==============================
// MEMBER NOTIFICATIONS
// ==============================

export function useMemberNotifications() {

  const { user } = useAuth()

  const {
    member,
    membershipStatus,
    daysRemaining,
    memberPayments
  } = useMemberData()

  const [complaints, setComplaints] = useState([])

  const [loadedUserId, setLoadedUserId] = useState(null)

  // Fetch Real Member Complaints

  useEffect(() => {

    setComplaints([])
    setLoadedUserId(null)

    if (
      !user?.id ||
      user.role !== 'member'
    ) return

    const controller = new AbortController()

    let active = true
    let busy = false

    async function fetchComplaints() {

      if (!active || busy) return

      busy = true

      try {

        const records = []

        let page = 1
        let totalPages = 1

        do {

          const res = await api.get(
            '/complaints/my-complaints',
            {
              params: {
                page,
                limit: 50
              },
              signal: controller.signal
            }
          )

          if (!active) return

          if (
            !res.data.success ||
            !Array.isArray(res.data.complaints)
          ) {

            throw new Error(
              'Unable to load complaints'
            )

          }

          records.push(...res.data.complaints)

          totalPages = Number(
            res.data.totalPages || 1
          )

          page += 1

        } while (
          active &&
          page <= totalPages
        )

        if (active) {

          setComplaints(records)
          setLoadedUserId(user.id)

        }

      } catch (error) {

        if (active && !controller.signal.aborted) {

          console.error(
            'Unable to refresh complaint notifications',
            error
          )

        }

      } finally {

        busy = false

      }

    }

    function refresh() {

      if (document.visibilityState === 'visible') {

        fetchComplaints()

      }

    }

    fetchComplaints()

    const interval = setInterval(refresh, 30000)

    window.addEventListener('focus', refresh)

    window.addEventListener('online', refresh)

    document.addEventListener(
      'visibilitychange',
      refresh
    )

    return () => {

      active = false

      controller.abort()

      clearInterval(interval)

      window.removeEventListener('focus', refresh)

      window.removeEventListener('online', refresh)

      document.removeEventListener(
        'visibilitychange',
        refresh
      )

    }

  }, [user?.id, user?.role])

  const notifications = []

  if (
    !member ||
    user?.role !== 'member'
  ) return notifications

  const memberId = getId(member)

  const visibleComplaints =
    loadedUserId === user.id
      ? complaints
      : []

  // ==============================
  // COMPLAINT NOTIFICATIONS
  // ==============================

  visibleComplaints.forEach(complaint => {

    const notificationId =
      `complaint-${getId(complaint)}-${complaint.status}-${complaint.updatedAt || 'initial'}`

    if (complaint.status === 'Resolved') {

      notifications.push({

        id: notificationId,

        title: 'Complaint Resolved',

        message:
          `Your complaint "${complaint.subject}" has been resolved. Open Complaints to view the response.`,

        type: 'info',

        page: 'complaints'

      })

    }

    else if (complaint.status === 'In Progress') {

      notifications.push({

        id: notificationId,

        title: 'Complaint In Progress',

        message:
          `The administrator is working on your complaint "${complaint.subject}".`,

        type: 'info',

        page: 'complaints'

      })

    }

    else if (complaint.status === 'Rejected') {

      notifications.push({

        id: notificationId,

        title: 'Complaint Rejected',

        message:
          `Your complaint "${complaint.subject}" was rejected. Open Complaints to view the reason.`,

        type: 'warning',

        page: 'complaints'

      })

    }

    else if (complaint.response) {

      notifications.push({

        id: notificationId,

        title: 'New Admin Response',

        message:
          `The administrator replied to your complaint "${complaint.subject}".`,

        type: 'info',

        page: 'complaints'

      })

    }

  })

  // ==============================
  // MEMBERSHIP NOTIFICATIONS
  // ==============================

  if (membershipStatus === 'Pending') {

    notifications.push({

      id: `activation-${memberId}`,

      title: 'Membership Activation Pending',

      message:
        'Your membership is awaiting payment approval. Visit Membership to view your activation options.',

      type: 'warning',

      page: 'membership'

    })

  }

  else if (membershipStatus === 'Expired') {

    notifications.push({

      id: `expired-${memberId}-${member.expiry}`,

      title: 'Membership Expired',

      message:
        'Your membership has expired. Visit Membership to request renewal.',

      type: 'danger',

      page: 'membership'

    })

  }

  else if (
    membershipStatus === 'Active' &&
    Number.isFinite(daysRemaining) &&
    daysRemaining <= 7 &&
    daysRemaining > 0
  ) {

    notifications.push({

      id: `expiry-${memberId}-${member.expiry}`,

      title: 'Membership Expiring Soon',

      message:
        `Your membership expires in ${daysRemaining} day(s).`,

      type: 'warning',

      page: 'membership'

    })

  }

  // ==============================
  // PAYMENT NOTIFICATIONS
  // ==============================

  memberPayments.forEach(payment => {

    const paymentId = getId(payment)

    const isRenewal = payment.type === 'Renewal'

    // Pending Payment

    if (payment.status === 'Pending') {

      notifications.push({

        id: `payment-${paymentId}-pending`,

        title: isRenewal
          ? 'Renewal Request Pending'
          : 'Payment Approval Pending',

        message:
          `Your payment of ${formatMoney(payment.amount)} is awaiting administrator approval.`,

        type: 'warning',

        page: 'payments'

      })

    }

    // Approved Payment

    else if (payment.status === 'Paid') {

      notifications.push({

        id: `payment-${paymentId}-paid`,

        title: isRenewal
          ? 'Membership Renewal Approved'
          : 'Payment Approved',

        message:
          `Your payment of ${formatMoney(payment.amount)} has been approved.`,

        type: 'info',

        page: 'payments'

      })

    }

    // Rejected Payment

    else if (payment.status === 'Rejected') {

      notifications.push({

        id: `payment-${paymentId}-rejected`,

        title: 'Payment Rejected',

        message:
          payment.rejectionReason ||
          'Your payment request was rejected. Open Payments for more information.',

        type: 'danger',

        page: 'payments'

      })

    }

  })

  return sortNotifications(notifications)

}
