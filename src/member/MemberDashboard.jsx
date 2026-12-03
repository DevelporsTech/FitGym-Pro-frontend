import React, { useState, useEffect } from 'react'

import {
  Dumbbell,
  CreditCard,
  ShieldCheck,
  CalendarCheck,
  CalendarDays,
  Wallet,
  Clock,
  UserRound,
  Award,
  ArrowRight,
  Receipt,
  RefreshCw,
  Eye
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { useGym } from '../context/GymContext'
import useMemberData from '../context/useMemberData'

import RealMemberProfile from './RealMemberProfile'
import MemberComplaints from './MemberComplaints'
import MembershipRenewal from './MembershipRenewal'
import PaymentProofViewer from './PaymentProofViewer'
import api from '../api/axios'

function MemberDashboard({ activePage, setActivePage }) {

  const { settings } = useGym()

  const { user, refreshing: profileRefreshing, syncError: profileSyncError } = useAuth()

  const {
    member,
    memberPlan,
    memberPayments,
    memberAttendance,
    trainers,
    totalPaid,
    pendingAmount,
    daysRemaining,
    membershipStatus,
    totalVisits,
    loading,
    error,
    refreshing,
    syncError,
    refreshAll
  } = useMemberData()

  const [selectedReceipt, setSelectedReceipt] = useState(null)
  const [selectedProof, setSelectedProof] = useState(null)

  useEffect(() => {
    setSelectedProof(null)
  }, [activePage, user?.id])

  const [receiptLoading, setReceiptLoading] = useState(false)

  const [receiptError, setReceiptError] = useState('')

  const [manualRefreshing, setManualRefreshing] = useState(false)
  const [refreshNotice, setRefreshNotice] = useState('')

  async function handleRefresh() {
    if (manualRefreshing) return
    setManualRefreshing(true)
    setRefreshNotice('')
    try {
      const success = await refreshAll()
      setRefreshNotice(success ? 'Dashboard updated.' : 'Some data could not refresh. Please try again.')
    } catch (error) {
      setRefreshNotice('Unable to refresh dashboard.')
    } finally {
      setManualRefreshing(false)
    }
  }

  const isRefreshing = refreshing || profileRefreshing || manualRefreshing
  const primaryColor = settings.primaryColor

  const firstName =
    user?.name?.trim().split(/\s+/)[0] || 'Member'

  const cardStyle =
    'min-w-0 bg-[#111418] border border-gray-800 rounded-xl p-5'

  // Format Date

  function formatDate(date) {

    if (!date) return '-'

    const value = new Date(date)

    if (Number.isNaN(value.getTime())) return '-'

    return value.toLocaleDateString('en-GB', {
      timeZone: 'Asia/Karachi',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })

  }

  // Format Currency

  function formatMoney(amount) {

    return `Rs. ${Number(amount || 0).toLocaleString('en-PK')}`

  }

  // Fetch Real Payment Receipt

  async function openReceipt(paymentId) {

    if (receiptLoading) return

    setReceiptLoading(true)
    setReceiptError('')
    setSelectedReceipt(null)

    try {

      const res = await api.get(
        `/payments/${paymentId}/receipt`
      )

      if (!res.data.success || !res.data.receipt) {

        throw new Error('Receipt not available')

      }

      setSelectedReceipt(res.data.receipt)

    } catch (error) {

      setReceiptError(
        error.response?.data?.message ||
        error.message ||
        'Unable to load receipt'
      )

    } finally {

      setReceiptLoading(false)

    }

  }

  // Loading Screen

  if (loading) {

    return (

      <div className="min-h-[60vh] flex flex-col items-center justify-center">

        <RefreshCw
          size={40}
          className="animate-spin"
          style={{ color: primaryColor }}
        />

        <p className="text-gray-400 mt-4">

          Loading your dashboard...

        </p>

      </div>

    )

  }

  // Error Screen

  if (error) {

    return (

      <div className="p-6 text-center">

        <h2 className="text-2xl font-bold text-red-400">

          Unable to Load Dashboard

        </h2>

        <p className="text-gray-400 mt-3">

          {error}

        </p>

        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="px-5 py-3 rounded-lg mt-5 font-semibold cursor-pointer"
          style={{ backgroundColor: primaryColor }}
        >

          {isRefreshing ? 'Refreshing...' : 'Retry Dashboard'}

        </button>
        {refreshNotice && <p role="status" className="mt-3 text-gray-400">{refreshNotice}</p>}

      </div>

    )

  }

  // Member Not Found

  if (!member) {

    return (

      <div className="p-6 text-center">

        <UserRound
          size={50}
          className="mx-auto text-gray-500"
        />

        <h2 className="text-2xl font-bold mt-4">

          Member Not Found

        </h2>

        <p className="text-gray-400 mt-2">

          Please contact your gym administrator.

        </p>

      </div>

    )

  }

  // Dashboard Statistics

  const stats = [

    {
      title: 'Membership Plan',
      value: member.plan,
      icon: CreditCard
    },

    {
      title: 'Membership Status',
      value: membershipStatus,
      icon: ShieldCheck
    },

    {
      title: 'Total Visits',
      value: totalVisits,
      icon: CalendarCheck
    },

    {
      title: 'Days Remaining',
      value: daysRemaining,
      icon: Clock
    }

  ]

  // Digital Membership Card

  function renderMembershipCard() {

    return (

      <div
        className="relative overflow-hidden rounded-2xl p-6 md:p-8 border"
        style={{
          borderColor: primaryColor,
          background: `linear-gradient(135deg, #111418, ${primaryColor}20)`
        }}
      >

        <Dumbbell
          size={180}
          className="absolute -right-8 -bottom-8 opacity-5"
        />

        <div className="relative">

          <div className="flex items-center justify-between gap-4">

            <div className="flex items-center gap-3">

              {settings.logo ? (

                <img
                  src={settings.logo}
                  alt="Gym Logo"
                  className="w-12 h-12 object-contain"
                />

              ) : (

                <Dumbbell
                  size={35}
                  style={{ color: primaryColor }}
                />

              )}

              <h2 className="text-xl font-bold">

                {settings.gymName}

              </h2>

            </div>

            <span
              className="px-3 py-1 rounded-full text-sm font-semibold"
              style={{
                color: primaryColor,
                backgroundColor: `${primaryColor}20`
              }}
            >

              {member.plan}

            </span>

          </div>

          <p className="text-gray-400 text-xs tracking-widest mt-8">

            DIGITAL MEMBERSHIP CARD

          </p>

          <h2 className="text-3xl font-bold mt-2">

            {user?.name || member.name}

          </h2>

          <p
            className="mt-2 font-semibold tracking-wider break-all"
            style={{ color: primaryColor }}
          >

            {member.id}

          </p>

          <div className="grid grid-cols-2 gap-4 mt-8">

            <div>

              <p className="text-gray-400 text-sm">

                Joining Date

              </p>

              <p className="font-semibold mt-1">

                {formatDate(member.joining)}

              </p>

            </div>

            <div>

              <p className="text-gray-400 text-sm">

                Expiry Date

              </p>

              <p className="font-semibold mt-1">

                {membershipStatus === 'Pending'
                ? 'Awaiting Payment Approval'
                : formatDate(member.expiry)}

              </p>

            </div>

          </div>

          <div className="mt-6">

            <span
              className={`px-3 py-1 rounded-full text-sm ${
                membershipStatus === 'Active'
                  ? 'bg-green-500/10 text-green-400'
                  : membershipStatus === 'Expired'
                    ? 'bg-red-500/10 text-red-400'
                    : 'bg-yellow-500/10 text-yellow-400'
              }`}
            >

              {membershipStatus}

            </span>

          </div>

        </div>

      </div>

    )

  }

  // Attendance History

  function renderAttendance(limit) {

    const records = [...memberAttendance].sort(
      (a, b) => String(b.date).localeCompare(String(a.date))
    )

    const visibleRecords = limit
      ? records.slice(0, limit)
      : records

    return (

      <div className={cardStyle}>

        <h2 className="text-xl font-bold mb-5">

          Attendance History

        </h2>

        {visibleRecords.length === 0 ? (

          <div className="text-center py-10">

            <CalendarDays
              size={40}
              className="mx-auto text-gray-500"
            />

            <p className="text-gray-400 mt-3">

              No attendance recorded yet.

            </p>

          </div>

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm whitespace-nowrap">

              <thead className="text-gray-400 border-b border-gray-800">

                <tr>

                  {[
                    'Date',
                    'Check In',
                    'Check Out',
                    'Status'
                  ].map(title => (

                    <th
                      key={title}
                      className="text-left p-3"
                    >

                      {title}

                    </th>

                  ))}

                </tr>

              </thead>

              <tbody>

                {visibleRecords.map(record => (

                  <tr
                    key={record._id || record.id}
                    className="border-b border-gray-800"
                  >

                    <td className="p-3">

                      {formatDate(record.date)}

                    </td>

                    <td className="p-3">

                      {record.checkIn || '-'}

                    </td>

                    <td className="p-3">

                      {record.checkOut || '-'}

                    </td>

                    <td className="p-3">

                      <span className="text-green-400">

                        Present

                      </span>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        )}

      </div>

    )

  }

  // Payment History

  function renderPayments() {

    return (

      <div className="space-y-6">

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

          <div className={cardStyle}>

            <Wallet
              size={28}
              className="text-green-400"
            />

            <p className="text-gray-400 mt-3">

              Total Paid

            </p>

            <h2 className="text-3xl font-bold mt-2">

              {formatMoney(totalPaid)}

            </h2>

          </div>

          <div className={cardStyle}>

            <Clock
              size={28}
              className="text-yellow-400"
            />

            <p className="text-gray-400 mt-3">

              Pending Amount

            </p>

            <h2 className="text-3xl font-bold mt-2">

              {formatMoney(pendingAmount)}

            </h2>

          </div>

        </div>

        <div className={cardStyle}>

          <h2 className="text-xl font-bold mb-5">

            Payment History

          </h2>

          {receiptError && (

            <p className="text-red-400 mb-4">

              {receiptError}

            </p>

          )}

          {memberPayments.length === 0 ? (

            <div className="text-center py-10">

              <Wallet
                size={40}
                className="mx-auto text-gray-600"
              />

              <p className="text-gray-400 mt-3">

                No payment records available.

              </p>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-sm whitespace-nowrap">

                <thead className="text-gray-400 border-b border-gray-800">

                  <tr>

                    {[
                      'Payment ID',
                      'Amount',
                      'Date',
                      'Method',
                      'Status',
                      'Proof',
                      'Receipt'
                    ].map(title => (

                      <th
                        key={title}
                        className="text-left p-3"
                      >

                        {title}

                      </th>

                    ))}

                  </tr>

                </thead>

                <tbody>

                  {memberPayments.map(payment => {

                    const paymentId =
                      payment._id || payment.id || ''

                    return (

                      <tr
                        key={paymentId}
                        className="border-b border-gray-800 hover:bg-white/5"
                      >

                        <td
                          className="p-3"
                          title={paymentId}
                        >

                          {paymentId.length > 16
                            ? `${paymentId.slice(0, 16)}...`
                            : paymentId}

                          {payment.type === 'Renewal' && (

                            <p
                              className="text-xs mt-1"
                              style={{ color: primaryColor }}
                            >

                              Renewal: {payment.requestedPlan}

                            </p>

                          )}

                        </td>

                        <td className="p-3 font-semibold">

                          {formatMoney(payment.amount)}

                        </td>

                        <td className="p-3">

                          {formatDate(payment.date)}

                        </td>

                        <td className="p-3">

                          {payment.method}

                        </td>

                        <td className="p-3">

                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                              payment.status === 'Paid'
                                ? 'bg-green-500/10 text-green-400'
                                : payment.status === 'Rejected'
                                  ? 'bg-red-500/10 text-red-400'
                                  : 'bg-yellow-500/10 text-yellow-400'
                            }`}
                          >

                            {payment.status}

                          </span>

                        </td>

                        <td className="p-3">
                          {payment.hasPaymentProof ? (
                            <button
                              type="button"
                              disabled={receiptLoading}
                              onClick={() => setSelectedProof(payment)}
                              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold hover:opacity-80 disabled:opacity-50"
                              style={{ color: primaryColor, backgroundColor: `${primaryColor}15` }}
                            >
                              <Eye size={17} />
                              View Proof
                            </button>
                          ) : (
                            <span className="text-gray-500 text-xs">Not Attached</span>
                          )}
                        </td>

                        <td className="p-3">

                          {payment.status === 'Paid' ? (

                            <button
                              type="button"
                              disabled={receiptLoading}
                              onClick={() => openReceipt(paymentId)}
                              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold cursor-pointer hover:opacity-80 disabled:opacity-50"
                              style={{
                                color: primaryColor,
                                backgroundColor: `${primaryColor}15`
                              }}
                            >

                              <Receipt size={17} />

                              {receiptLoading
                                ? 'Loading...'
                                : 'View Receipt'}

                            </button>

                          ) : (

                            <span className="text-gray-500 text-xs">

                              {payment.status === 'Rejected'
                                ? 'Rejected'
                                : 'Awaiting Approval'}

                            </span>

                          )}

                        </td>

                      </tr>

                    )

                  })}

                </tbody>

              </table>

            </div>

          )}

        </div>

        {/* Payment Screenshot Modal */}
        {selectedProof && (
          <PaymentProofViewer
            key={selectedProof._id || selectedProof.id}
            payment={memberPayments.find(item =>
              (item._id || item.id) === (selectedProof._id || selectedProof.id)
            ) || selectedProof}
            onClose={() => setSelectedProof(null)}
          />
        )}

        {/* Real Receipt Modal */}

        {selectedReceipt && (

          <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">

            <div className="bg-[#111418] border border-gray-800 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">

              <div className="text-center">

                <Receipt
                  size={45}
                  className="mx-auto"
                  style={{ color: primaryColor }}
                />

                <h2 className="text-2xl font-bold mt-4">

                  Payment Receipt

                </h2>

                <p className="text-gray-400 mt-2">

                  {settings.gymName}

                </p>

              </div>

              <div className="space-y-4 mt-6">

                {[
                  ['Receipt Number', selectedReceipt.receiptNumber],
                  ['Member Name', selectedReceipt.memberName],
                  ['Membership Plan', selectedReceipt.plan],
                  ['Amount', formatMoney(selectedReceipt.amount)],
                  ['Payment Method', selectedReceipt.method],
                  ['Payment Date', formatDate(selectedReceipt.date)],
                  ['Expiry Date', formatDate(selectedReceipt.expiry)],
                  ['Status', selectedReceipt.status]
                ].map(([label, value]) => (

                  <div
                    key={label}
                    className="flex justify-between gap-4 border-b border-gray-800 pb-3"
                  >

                    <span className="text-gray-400">

                      {label}

                    </span>

                    <span className="font-semibold text-right break-all">

                      {value || '-'}

                    </span>

                  </div>

                ))}

              </div>

              <button
                onClick={() => setSelectedReceipt(null)}
                className="w-full py-3 rounded-lg mt-6 font-semibold cursor-pointer"
                style={{ backgroundColor: primaryColor }}
              >

                Close Receipt

              </button>

            </div>

          </div>

        )}

      </div>

    )

  }

  return (

    <div className="min-w-0 space-y-6">
      {(syncError || profileSyncError) && (
        <p role="alert" className="rounded-lg bg-yellow-500/10 text-yellow-400 p-3 text-sm">
          { [profileSyncError, syncError].filter(Boolean).join(' — ') }. Some displayed records may be outdated or unavailable.
        </p>
      )}
      {refreshNotice && <p role="status" className="text-sm text-gray-300">{refreshNotice}</p>}


      {/* DASHBOARD PAGE */}

      {activePage === 'dashboard' && (

        <>

          <div>

            <h1 className="text-3xl font-bold">

              Welcome, {firstName}!

            </h1>

            <p className="text-gray-400 mt-2">

              Manage your membership and gym activity.

            </p>

          </div>

          {/* Statistics Cards */}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

            {stats.map(stat => (

              <div
                key={stat.title}
                className={cardStyle}
              >

                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center"
                  style={{
                    backgroundColor: `${primaryColor}20`,
                    color: primaryColor
                  }}
                >

                  <stat.icon size={25} />

                </div>

                <p className="text-gray-400 mt-4">

                  {stat.title}

                </p>

                <h2 className="text-2xl font-bold mt-2 wrap-break-word">

                  {stat.value}

                </h2>

              </div>

            ))}

          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

            {renderMembershipCard()}

            <div className={cardStyle}>

              <Wallet
                size={35}
                style={{ color: primaryColor }}
              />

              <p className="text-gray-400 mt-5">

                Total Payments

              </p>

              <h2 className="text-4xl font-bold mt-2">

                {formatMoney(totalPaid)}

              </h2>

              <p className="text-gray-400 mt-5">

                Pending: {formatMoney(pendingAmount)}

              </p>

              <button
                type="button"
                onClick={() => setActivePage('payments')}
                className="flex items-center gap-2 mt-6 font-semibold cursor-pointer"
                style={{ color: primaryColor }}
              >

                View Payment History

                <ArrowRight size={18} />

              </button>

            </div>

          </div>

          {membershipStatus !== 'Active' && (
            <button type="button" onClick={() => setActivePage('membership')}
              className="px-5 py-3 rounded-lg font-semibold" style={{ backgroundColor: primaryColor }}>
              {membershipStatus === 'Pending' ? 'Activate Membership' : 'Renew Membership'}
            </button>
          )}

          {renderAttendance(5)}

        </>

      )}

      {/* MEMBERSHIP PAGE */}

      {activePage === 'membership' && (

        <>

          <h1 className="text-3xl font-bold">

            My Membership

          </h1>

          {renderMembershipCard()}

          <div className={cardStyle}>

            <h2 className="text-xl font-bold mb-4">

              Membership Details

            </h2>

            <div className="space-y-3 text-gray-300">

              <p>

                Current Plan: {member.plan}

              </p>

              <p>

                Plan Price: {
                  memberPlan
                    ? formatMoney(memberPlan.price)
                    : 'Not available'
                }

              </p>

              <p>

                Duration: {memberPlan?.duration || '-'} days

              </p>

              <p>

                Days Remaining: {daysRemaining}

              </p>

              <p>

                Status: {membershipStatus}

              </p>

            </div>

          </div>

          <MembershipRenewal />

        </>

      )}

      {/* ATTENDANCE PAGE */}

      {activePage === 'attendance' && (

        <>

          <h1 className="text-3xl font-bold">

            My Attendance

          </h1>

          <div className={cardStyle}>

            <CalendarCheck
              size={30}
              style={{ color: primaryColor }}
            />

            <p className="text-gray-400 mt-3">

              Total Gym Visits

            </p>

            <h2 className="text-3xl font-bold mt-2">

              {totalVisits}

            </h2>

          </div>

          {renderAttendance()}

        </>

      )}

      {/* PAYMENTS PAGE */}

      {activePage === 'payments' && (

        <>

          <h1 className="text-3xl font-bold">

            My Payments

          </h1>

          <p className="text-gray-400">

            View your payment history, screenshots and receipts.

          </p>

          {renderPayments()}

        </>

      )}

      {/* TRAINERS PAGE */}

      {activePage === 'trainers' && (

        <>

          <h1 className="text-3xl font-bold">

            Our Trainers

          </h1>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

            {trainers.map(trainer => (

              <div
                key={trainer._id || trainer.id}
                className="bg-[#111418] border border-gray-800 rounded-xl overflow-hidden"
              >

                <div className="relative h-64">

                  <div className="absolute inset-0 flex items-center justify-center">

                    <UserRound
                      size={60}
                      className="text-gray-600"
                    />

                  </div>

                  {trainer.image && (

                    <img
                      key={trainer.image}
                      src={trainer.image}
                      alt={trainer.name}
                      className="relative w-full h-full object-cover object-top"
                      onError={e => {
                        e.currentTarget.style.display = 'none'
                      }}
                    />

                  )}

                </div>

                <div className="p-5 space-y-3">

                  <h2 className="text-xl font-bold">

                    {trainer.name}

                  </h2>

                  <p style={{ color: primaryColor }}>

                    {trainer.specialization}

                  </p>

                  <div className="flex items-center gap-2 text-gray-400">

                    <Award size={18} />

                    {trainer.experience} Years Experience

                  </div>

                  <div className="flex items-center gap-2 text-gray-400">

                    <Clock size={18} />

                    {trainer.availability}

                  </div>

                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                      trainer.status === 'Available'
                        ? 'bg-green-500/10 text-green-400'
                        : 'bg-yellow-500/10 text-yellow-400'
                    }`}
                  >

                    {trainer.status}

                  </span>

                </div>

              </div>

            ))}

          </div>

          {trainers.length === 0 && (

            <p className="text-gray-400">

              No trainers available.

            </p>

          )}

        </>

      )}

      {/* COMPLAINTS PAGE */}

      {activePage === 'complaints' && (

        <>

          <h1 className="text-3xl font-bold">

            My Complaints

          </h1>

          <MemberComplaints />

        </>

      )}

      {/* PROFILE PAGE */}

      {activePage === 'profile' && (

        <RealMemberProfile />

      )}

    </div>

  )

}

export default MemberDashboard
