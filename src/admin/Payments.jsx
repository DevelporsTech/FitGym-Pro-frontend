
import React, { useState, useEffect, useRef } from 'react'

import {
  Wallet,
  Clock,
  CreditCard,
  Plus,
  Search,
  X,
  Trash2,
  CheckCircle,
  Printer,
  RefreshCw,
  Eye,
  ImagePlus,
  UploadCloud,
  ShieldCheck,
  LoaderCircle,
  ZoomIn,
  ZoomOut
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useToast } from '../context/ToastContext'
import { useGymData } from '../context/GymDataContext'

import EmptyState from '../components/EmptyState'
import api from '../api/axios'

export const initialPayments = []

const allowedImageTypes = [
  'image/jpeg',
  'image/png',
  'image/webp'
]

const maxImageSize = 5 * 1024 * 1024

function Payments() {

  const {
    members,
    payments,
    plans,
    approvePayment,
    rejectPayment,
    refreshData,
    loading,
    error: dataError
  } = useGymData()

  const { settings } = useGym()
  const { showToast } = useToast()

  const primaryColor = settings.primaryColor

  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [receipt, setReceipt] = useState(null)
  const [error, setError] = useState('')

  const [paymentProof, setPaymentProof] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [dragging, setDragging] = useState(false)

  const [proofPayment, setProofPayment] = useState(null)
  const [proofUrl, setProofUrl] = useState('')
  const [proofLoading, setProofLoading] = useState(false)
  const [proofError, setProofError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [proofRetry, setProofRetry] = useState(0)

  const fileInputRef = useRef(null)
  const busyRef = useRef(false)

  function emptyForm() {

    return {
      memberId: '',
      amount: '',
      planId: '',
      transactionReference: '',
      method: 'Cash'
    }

  }

  const [formData, setFormData] = useState(emptyForm)

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-700 rounded-lg px-4 py-3 outline-none text-white focus:border-(--gym-primary)'

  const cardStyle =
    'bg-[#111418] border border-gray-800 rounded-xl p-5'

  const proofRequired = formData.method !== 'Cash'

  // Create Local Image Preview

  useEffect(() => {

    if (!paymentProof) {
      setImagePreview('')
      return
    }

    const url = URL.createObjectURL(paymentProof)

    setImagePreview(url)

    return () => {
      URL.revokeObjectURL(url)
    }

  }, [paymentProof])

  // Securely Load Payment Screenshot

  useEffect(() => {

    if (!proofPayment) return

    const controller = new AbortController()

    let active = true
    let objectUrl = ''

    async function loadProof() {

      setProofLoading(true)
      setProofError('')
      setProofUrl('')

      try {

        const id = proofPayment.id || proofPayment._id

        const response = await api.get(
          `/payments/${id}/proof`,
          {
            responseType: 'blob',
            signal: controller.signal,
            timeout: 30000
          }
        )

        if (!active) return

        const image = response.data

        if (
          !(image instanceof Blob) ||
          !allowedImageTypes.includes(image.type) ||
          image.size === 0 ||
          image.size > maxImageSize
        ) {

          throw new Error('Invalid payment screenshot')

        }

        objectUrl = URL.createObjectURL(image)

        setProofUrl(objectUrl)

      } catch (error) {

        if (!active || controller.signal.aborted) return

        setProofError(
          'Unable to load payment screenshot. Please try again.'
        )

      } finally {

        if (active) {
          setProofLoading(false)
        }

      }

    }

    loadProof()

    return () => {

      active = false

      controller.abort()

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }

    }

  }, [proofPayment, proofRetry])

  // Close Screenshot With Escape

  useEffect(() => {

    if (!proofPayment) return

    function handleKeyDown(e) {

      if (e.key === 'Escape') {

        setProofPayment(null)
        setProofUrl('')
        setProofError('')
        setZoom(1)

      }

    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {

      window.removeEventListener(
        'keydown',
        handleKeyDown
      )

    }

  }, [proofPayment])

  // Format Currency

  function formatMoney(amount) {

    return `Rs. ${Number(amount).toLocaleString('en-PK')}`

  }

  // Payment Statistics

  const totalPaid = payments
    .filter(payment => payment.status === 'Paid')
    .reduce(
      (total, payment) => total + Number(payment.amount),
      0
    )

  const totalPending = payments
    .filter(payment => payment.status === 'Pending')
    .reduce(
      (total, payment) => total + Number(payment.amount),
      0
    )

  const pendingRenewals = payments.filter(
    payment =>
      payment.type === 'Renewal' &&
      payment.status === 'Pending'
  ).length

  // Search And Filter

  const filteredPayments = payments.filter(payment => {

    const query = search.trim().toLowerCase()

    const matchesSearch = [
      payment.memberName,
      payment.id || payment._id,
      payment.memberId,
      payment.transactionReference,
      payment.requestedPlan
    ].some(value =>
      String(value || '').toLowerCase().includes(query)
    )

    const matchesStatus =
      statusFilter === 'All' ||
      payment.status === statusFilter

    return matchesSearch && matchesStatus

  })

  // Reset Image

  function resetImage() {

    setPaymentProof(null)
    setImagePreview('')
    setDragging(false)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

  }

  // Open Payment Modal

  function openModal() {

    if (busyRef.current || loading) return

    setFormData(emptyForm())
    resetImage()
    setError('')
    setShowModal(true)

  }

  // Close Payment Modal

  function closeModal() {

    if (busyRef.current) return

    setShowModal(false)
    resetImage()
    setError('')

  }

  // Handle Form Changes

  function handleChange(e) {

    if (busyRef.current) return

    const { name, value } = e.target

    setError('')

    if (name === 'memberId') {

      const member = members.find(
        item => (item.id || item._id) === value
      )

      const plan = plans.find(
        item =>
          item.name === member?.plan &&
          item.status === 'Active'
      )

      resetImage()

      setFormData(previous => ({
        ...previous,
        memberId: value,
        amount: plan?.price ?? '',
        planId: plan?.id || plan?._id || '',
        transactionReference: ''
      }))

    } else if (name === 'method') {

      resetImage()

      setFormData(previous => ({
        ...previous,
        method: value,
        transactionReference: ''
      }))

    } else {

      setFormData(previous => ({
        ...previous,
        [name]: value
      }))

    }

  }

  // Show Validation Error

  function showFormError(message) {

    setError(message)
    showToast(message, 'error')

  }

  // Validate Screenshot

  function validateImage(file) {

    if (!file) {
      return 'Please select a payment screenshot.'
    }

    if (!allowedImageTypes.includes(file.type)) {
      return 'Only JPG, PNG and WEBP images are allowed.'
    }

    if (file.size === 0) {
      return 'The selected image is empty.'
    }

    if (file.size > maxImageSize) {
      return 'Image size must not exceed 5 MB.'
    }

    return ''

  }

  // Select Screenshot

  function selectImage(file) {

    if (busyRef.current || !file) return

    const validationError = validateImage(file)

    if (validationError) {

      showFormError(validationError)
      return

    }

    setPaymentProof(file)
    setError('')

  }

  function handleFileChange(e) {

    selectImage(e.target.files?.[0])

    e.target.value = ''

  }

  function handleDrop(e) {

    e.preventDefault()

    setDragging(false)

    if (busyRef.current) return

    const files = e.dataTransfer.files

    if (files.length !== 1) {

      showFormError('Please select only one screenshot.')
      return

    }

    selectImage(files[0])

  }

  // View Private Screenshot

  function handleViewProof(payment) {

    if (!payment.hasPaymentProof) {

      showToast('No payment screenshot attached.', 'error')
      return

    }

    setProofUrl('')
    setProofError('')
    setProofLoading(true)
    setZoom(1)
    setProofPayment(payment)

  }

  function closeProof() {

    setProofPayment(null)
    setProofUrl('')
    setProofError('')
    setProofLoading(false)
    setZoom(1)

  }

  // Add Payment

  async function handleSubmit(e) {

    e.preventDefault()

    if (busyRef.current || loading) return

    setError('')

    if (!formData.memberId || !formData.planId) {

      return showFormError(
        'Select a member with an available plan.'
      )

    }

    if (proofRequired && !paymentProof) {

      return showFormError(
        'Payment screenshot is required for this method.'
      )

    }

    if (paymentProof) {

      const validationError = validateImage(paymentProof)

      if (validationError) {

        return showFormError(validationError)

      }

    }

    busyRef.current = true
    setBusy(true)

    try {

      const data = new FormData()

      data.append('memberId', formData.memberId)
      data.append('planId', formData.planId)
      data.append('method', formData.method)

      data.append(
        'transactionReference',
        formData.transactionReference.trim()
      )

      if (paymentProof) {

        data.append('paymentProof', paymentProof)

      }

      const response = await api.post(
        '/payments',
        data,
        {
          timeout: 120000
        }
      )

      if (!response.data.success) {

        throw new Error(
          response.data.message || 'Unable to save payment.'
        )

      }

      setShowModal(false)
      setFormData(emptyForm())
      resetImage()

      showToast(
        'Payment request saved. Verify payment before approval.',
        'success'
      )

      try {

        await refreshData()

      } catch {

        showToast(
          'Payment saved. Please refresh the records.',
          'error'
        )

      }

    } catch (error) {

      showFormError(
        error.response?.data?.message ||
        error.message ||
        'Unable to save payment.'
      )

    } finally {

      busyRef.current = false
      setBusy(false)

    }

  }

  // Approve Payment

  async function handleMarkPaid(paymentId) {

    if (busyRef.current) return

    if (!window.confirm(
      'Have you independently verified that this payment was received? A screenshot alone is not confirmation of payment.'
    )) return

    busyRef.current = true
    setBusy(true)

    try {

      const result = await approvePayment(paymentId)

      showToast(
        result.message,
        result.success ? 'success' : 'error'
      )

    } catch {

      showToast('Unable to approve payment.', 'error')

    } finally {

      busyRef.current = false
      setBusy(false)

    }

  }

  // Reject Payment

  async function handleDelete(paymentId) {

    if (busyRef.current) return

    const reason = window.prompt(
      'Enter the reason for rejecting this payment:'
    )

    if (!reason?.trim()) return

    if (reason.trim().length > 500) {

      showToast(
        'Rejection reason must not exceed 500 characters.',
        'error'
      )

      return

    }

    busyRef.current = true
    setBusy(true)

    try {

      const result = await rejectPayment(
        paymentId,
        reason.trim()
      )

      showToast(
        result.message,
        result.success ? 'success' : 'error'
      )

    } catch {

      showToast('Unable to reject payment.', 'error')

    } finally {

      busyRef.current = false
      setBusy(false)

    }

  }

  // View Payment Receipt

  async function handleReceipt(payment) {

    if (busyRef.current) return

    busyRef.current = true
    setBusy(true)

    try {

      const id = payment.id || payment._id

      const response = await api.get(
        `/payments/${id}/receipt`
      )

      if (
        !response.data.success ||
        !response.data.receipt
      ) {

        throw new Error('Receipt unavailable')

      }

      setReceipt(response.data.receipt)

    } catch (error) {

      showToast(
        error.response?.data?.message ||
        'Unable to load receipt.',
        'error'
      )

    } finally {

      busyRef.current = false
      setBusy(false)

    }

  }

  const stats = [
    {
      title: 'Total Received',
      value: formatMoney(totalPaid),
      icon: Wallet,
      color: '#22c55e'
    },
    {
      title: 'Pending Payments',
      value: formatMoney(totalPending),
      icon: Clock,
      color: '#eab308'
    },
    {
      title: 'Renewal Requests',
      value: pendingRenewals,
      icon: CreditCard,
      color: primaryColor
    }
  ]

  return (

    <div className="space-y-6">

      {/* Page Heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold">
            Payments Management
          </h1>

          <p className="text-gray-400 mt-2">
            Manage payments and membership renewals.
          </p>

        </div>

        <div className="flex flex-wrap gap-3">

          <button
            type="button"
            disabled={busy || loading}
            onClick={refreshData}
            className="flex items-center gap-2 border border-gray-700 rounded-lg px-4 py-3 hover:bg-white/5 disabled:opacity-50"
          >

            <RefreshCw
              size={18}
              className={loading ? 'animate-spin' : ''}
            />

            Refresh Payments

          </button>

          <button
            type="button"
            disabled={busy || loading}
            onClick={openModal}
            className="flex items-center gap-2 px-5 py-3 rounded-lg font-semibold cursor-pointer hover:opacity-90 transition disabled:opacity-50"
            style={{ backgroundColor: primaryColor }}
          >

            <Plus size={20} />

            Add Payment

          </button>

        </div>

      </div>

      {dataError && (

        <p role="alert" className="text-red-400">
          {dataError}
        </p>

      )}

      {loading && (

        <p className="text-gray-400">
          Loading payments...
        </p>

      )}

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

        {stats.map(stat => (

          <div
            key={stat.title}
            className={cardStyle}
          >

            <div
              className="w-12 h-12 rounded-lg flex items-center justify-center"
              style={{
                color: stat.color,
                backgroundColor: `${stat.color}20`
              }}
            >

              <stat.icon size={25} />

            </div>

            <p className="text-gray-400 mt-4">
              {stat.title}
            </p>

            <h2 className="text-2xl font-bold mt-2">
              {stat.value}
            </h2>

          </div>

        ))}

      </div>

      {/* Search And Filter */}

      <div className={`${cardStyle} flex flex-col sm:flex-row gap-4`}>

        <div className="relative flex-1">

          <Search
            size={20}
            className="absolute left-3 top-3.5 text-gray-400"
          />

          <input
            type="text"
            aria-label="Search payments"
            placeholder="Search payments..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`${inputStyle} pl-10`}
          />

        </div>

        <select
          aria-label="Filter payment status"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className={`${inputStyle} sm:w-48`}
        >

          <option value="All">All Status</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Rejected">Rejected</option>

        </select>

      </div>

      {/* Payment Records */}

      <div className={cardStyle}>

        <div className="flex items-center justify-between gap-4 mb-5">

          <h2 className="text-xl font-bold">
            Payment Records
          </h2>

          <span className="text-gray-400 text-sm">
            {filteredPayments.length} Records
          </span>

        </div>

        {filteredPayments.length === 0 ? (

          <EmptyState
            title="No Payments Found"
            description="There are no payments matching your search."
            icon={Wallet}
            buttonText={
              search || statusFilter !== 'All'
                ? 'Clear Filters'
                : 'Add Payment'
            }
            onAction={() => {

              if (search || statusFilter !== 'All') {

                setSearch('')
                setStatusFilter('All')

              } else {

                openModal()

              }

            }}
          />

        ) : (

          <div className="overflow-x-auto">

            <table className="w-full text-sm whitespace-nowrap">

              <thead className="text-gray-400 border-b border-gray-800">

                <tr>

                  {[
                    'Payment ID',
                    'Member',
                    'Amount',
                    'Method',
                    'Date',
                    'Proof',
                    'Status',
                    'Actions'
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

                {filteredPayments.map(payment => {

                  const id = String(
                    payment.id || payment._id
                  )

                  return (

                    <tr
                      key={id}
                      className="border-b border-gray-800 hover:bg-white/5 transition"
                    >

                      <td className="p-3" title={id}>

                        {id.length > 16
                          ? `${id.slice(0, 16)}...`
                          : id}

                      </td>

                      <td className="p-3">

                        <p className="font-semibold">
                          {payment.memberName}
                        </p>

                        <p className="text-gray-500 text-xs mt-1">
                          {payment.memberId}
                        </p>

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

                        {payment.method}

                        {payment.transactionReference && (

                          <p className="text-gray-500 text-xs mt-1">
                            Ref: {payment.transactionReference}
                          </p>

                        )}

                      </td>

                      <td className="p-3">
                        {payment.date}
                      </td>

                      {/* Payment Proof Column */}

                      <td className="p-3">

                        {payment.hasPaymentProof ? (

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleViewProof(payment)}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg border transition hover:opacity-80 disabled:opacity-50"
                            style={{
                              color: primaryColor,
                              borderColor: `${primaryColor}40`,
                              backgroundColor: `${primaryColor}10`
                            }}
                          >

                            <Eye size={17} />

                            View Proof

                          </button>

                        ) : (

                          <span className="text-gray-500 text-xs">
                            Not Attached
                          </span>

                        )}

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

                        <div className="flex items-center gap-2">

                          {payment.status === 'Pending' && (

                            <>

                              <button
                                type="button"
                                disabled={busy || loading}
                                onClick={() => handleMarkPaid(id)}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-green-500/10 text-green-400 hover:bg-green-500/20 transition disabled:opacity-50"
                              >

                                <CheckCircle size={16} />

                                {payment.type === 'Renewal'
                                  ? 'Approve Renewal'
                                  : 'Mark Paid'}

                              </button>

                              <button
                                type="button"
                                disabled={busy || loading}
                                title="Reject Payment"
                                aria-label="Reject pending payment"
                                onClick={() => handleDelete(id)}
                                className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition disabled:opacity-50"
                              >

                                <Trash2 size={17} />

                              </button>

                            </>

                          )}

                          {payment.status === 'Paid' && (

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleReceipt(payment)}
                              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition disabled:opacity-50"
                            >

                              <Printer size={17} />

                              Receipt

                            </button>

                          )}

                        </div>

                      </td>

                    </tr>

                  )

                })}

              </tbody>

            </table>

          </div>

        )}

      </div>

      {/* Add Payment Modal */}

      {showModal && (

        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Add Payment"
            className="bg-[#111418] border border-gray-800 rounded-2xl p-6 w-full max-w-lg max-h-[90dvh] overflow-y-auto"
          >

            <div className="flex justify-between items-center mb-6">

              <h2 className="text-2xl font-bold">
                Add Payment
              </h2>

              <button
                type="button"
                disabled={busy}
                aria-label="Close"
                onClick={closeModal}
                className="text-gray-400 hover:text-white disabled:opacity-50"
              >

                <X size={24} />

              </button>

            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-4"
            >

              <fieldset
                disabled={busy}
                className="space-y-4 disabled:opacity-70"
              >

                {/* Member Selection */}

                <div>

                  <label
                    htmlFor="payment-member"
                    className="block text-gray-400 text-sm mb-2"
                  >
                    Select Member
                  </label>

                  <select
                    id="payment-member"
                    name="memberId"
                    value={formData.memberId}
                    onChange={handleChange}
                    className={inputStyle}
                    required
                  >

                    <option value="">
                      Select Member
                    </option>

                    {members.map(member => (

                      <option
                        key={member.id || member._id}
                        value={member.id || member._id}
                      >

                        {member.name} - {member.plan}

                      </option>

                    ))}

                  </select>

                </div>

                {/* Payment Amount */}

                <div>

                  <label
                    htmlFor="payment-amount"
                    className="block text-gray-400 text-sm mb-2"
                  >
                    Amount (PKR)
                  </label>

                  <input
                    id="payment-amount"
                    type="number"
                    name="amount"
                    value={formData.amount}
                    readOnly
                    className={inputStyle}
                  />

                </div>

                {/* Payment Method */}

                <div>

                  <label
                    htmlFor="payment-method"
                    className="block text-gray-400 text-sm mb-2"
                  >
                    Payment Method
                  </label>

                  <select
                    id="payment-method"
                    name="method"
                    value={formData.method}
                    onChange={handleChange}
                    className={inputStyle}
                  >

                    <option>Cash</option>
                    <option>JazzCash</option>
                    <option>EasyPaisa</option>
                    <option>Bank Transfer</option>

                  </select>

                </div>

                {/* Transaction Reference */}

                <div>

                  <label
                    htmlFor="transaction-reference"
                    className="block text-gray-400 text-sm mb-2"
                  >
                    Transaction Reference (Optional)
                  </label>

                  <input
                    id="transaction-reference"
                    name="transactionReference"
                    value={formData.transactionReference}
                    onChange={handleChange}
                    maxLength={100}
                    className={inputStyle}
                  />

                </div>

                {/* Payment Screenshot */}

                <div>

                  <div className="flex items-center justify-between mb-3">

                    <label className="text-gray-300 text-sm font-medium">
                      Payment Screenshot
                    </label>

                    <span
                      className={`text-xs ${
                        proofRequired
                          ? 'text-red-400'
                          : 'text-gray-500'
                      }`}
                    >

                      {proofRequired ? 'Required' : 'Optional'}

                    </span>

                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    aria-label="Select payment screenshot"
                    className="hidden"
                  />

                  {!paymentProof ? (

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={e => {

                        e.preventDefault()

                        if (!busy) {
                          setDragging(true)
                        }

                      }}
                      onDragLeave={() => setDragging(false)}
                      onDrop={handleDrop}
                      className="w-full border-2 border-dashed rounded-xl p-7 flex flex-col items-center justify-center transition"
                      style={{
                        borderColor: dragging
                          ? primaryColor
                          : '#374151',
                        backgroundColor: dragging
                          ? `${primaryColor}10`
                          : '#090b0e'
                      }}
                    >

                      <UploadCloud
                        size={32}
                        style={{ color: primaryColor }}
                      />

                      <p className="font-medium mt-3">
                        Click to upload or drag and drop
                      </p>

                      <p className="text-gray-500 text-xs mt-2">
                        JPG, PNG, WEBP — Maximum 5 MB
                      </p>

                    </button>

                  ) : (

                    <div className="bg-[#090b0e] border border-gray-800 rounded-xl p-4">

                      {imagePreview && (

                        <img
                          src={imagePreview}
                          alt="Selected payment screenshot"
                          className="w-full max-h-64 object-contain rounded-lg"
                        />

                      )}

                      <div className="flex items-center gap-2 mt-4">

                        <CheckCircle
                          size={18}
                          className="text-green-400 shrink-0"
                        />

                        <span className="text-sm truncate">
                          {paymentProof.name}
                        </span>

                      </div>

                      <p className="text-gray-500 text-xs mt-2">

                        {(paymentProof.size / 1024 / 1024).toFixed(2)} MB

                      </p>

                      <div className="grid grid-cols-2 gap-3 mt-4">

                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex items-center justify-center gap-2 border border-gray-700 rounded-lg py-2 text-sm hover:bg-white/5"
                        >

                          <ImagePlus size={16} />

                          Replace

                        </button>

                        <button
                          type="button"
                          onClick={resetImage}
                          className="flex items-center justify-center gap-2 bg-red-500/10 text-red-400 rounded-lg py-2 text-sm hover:bg-red-500/20"
                        >

                          <Trash2 size={16} />

                          Remove

                        </button>

                      </div>

                    </div>

                  )}

                </div>

                <div className="flex items-start gap-3 bg-green-500/5 border border-green-500/20 rounded-lg p-3">

                  <ShieldCheck
                    size={20}
                    className="text-green-400 shrink-0"
                  />

                  <p className="text-gray-400 text-xs">

                    Payment screenshots use protected storage.
                    Remove unrelated personal information
                    before uploading.

                  </p>

                </div>

              </fieldset>

              <p className="text-sm text-gray-400">

                New payments are Pending. The server sets
                the date and amount. Verify receipt of
                payment independently before approval.

              </p>

              {error && (

                <div
                  role="alert"
                  className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-red-400 text-sm"
                >

                  {error}

                </div>

              )}

              <div className="flex gap-3 pt-2">

                <button
                  type="button"
                  disabled={busy}
                  onClick={closeModal}
                  className="flex-1 border border-gray-700 rounded-lg py-3 hover:bg-white/5 disabled:opacity-50"
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  disabled={
                    busy ||
                    loading ||
                    (proofRequired && !paymentProof)
                  }
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-semibold hover:opacity-90 disabled:opacity-50"
                  style={{
                    backgroundColor: primaryColor
                  }}
                >

                  {busy && (

                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                  )}

                  {busy ? 'Saving...' : 'Save Payment'}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* Private Payment Screenshot Modal */}

      {proofPayment && (

        <div className="fixed inset-0 bg-black/90 z-60 flex items-center justify-center p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Payment Screenshot"
            className="bg-[#111418] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[92dvh] overflow-y-auto"
          >

            {/* Screenshot Modal Header */}

            <div className="flex items-center justify-between gap-4 p-5 border-b border-gray-800">

              <div>

                <div className="flex items-center gap-2">

                  <ShieldCheck
                    size={23}
                    style={{ color: primaryColor }}
                  />

                  <h2 className="text-xl font-bold">
                    Payment Screenshot
                  </h2>

                </div>

                <p className="text-gray-400 text-sm mt-2">
                  {proofPayment.memberName}
                </p>

              </div>

              <button
                type="button"
                autoFocus
                onClick={closeProof}
                aria-label="Close payment screenshot"
                className="text-gray-400 hover:text-white"
              >

                <X size={25} />

              </button>

            </div>

            {/* Payment Information */}

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5">

              <div>

                <p className="text-gray-500 text-xs">
                  Amount
                </p>

                <p
                  className="font-bold mt-1"
                  style={{ color: primaryColor }}
                >
                  {formatMoney(proofPayment.amount)}
                </p>

              </div>

              <div>

                <p className="text-gray-500 text-xs">
                  Payment Method
                </p>

                <p className="font-medium mt-1">
                  {proofPayment.method}
                </p>

              </div>

              <div>

                <p className="text-gray-500 text-xs">
                  Membership Plan
                </p>

                <p className="font-medium mt-1">
                  {proofPayment.requestedPlan || '-'}
                </p>

              </div>

              <div>

                <p className="text-gray-500 text-xs">
                  Status
                </p>

                <p className="font-medium mt-1">
                  {payments.find(
                    item =>
                      (item.id || item._id) ===
                      (proofPayment.id || proofPayment._id)
                  )?.status || proofPayment.status}
                </p>

              </div>

            </div>

            {/* Zoom Controls */}

            {proofUrl && !proofError && (

              <div className="flex items-center justify-center gap-4 border-y border-gray-800 p-3">

                <button
                  type="button"
                  aria-label="Zoom out"
                  disabled={zoom <= 1}
                  onClick={() =>
                    setZoom(previous =>
                      Math.max(1, previous - 0.25)
                    )
                  }
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30"
                >

                  <ZoomOut size={20} />

                </button>

                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="text-sm text-gray-300"
                >

                  {Math.round(zoom * 100)}%

                </button>

                <button
                  type="button"
                  aria-label="Zoom in"
                  disabled={zoom >= 3}
                  onClick={() =>
                    setZoom(previous =>
                      Math.min(3, previous + 0.25)
                    )
                  }
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30"
                >

                  <ZoomIn size={20} />

                </button>

              </div>

            )}

            {/* Screenshot Viewer */}

            <div className="p-4">

              <div className="bg-[#090b0e] border border-gray-800 rounded-xl min-h-64 max-h-[50dvh] overflow-auto">

                {proofLoading && (

                  <div className="min-h-64 flex flex-col items-center justify-center gap-4">

                    <LoaderCircle
                      size={36}
                      className="animate-spin"
                      style={{ color: primaryColor }}
                    />

                    <p className="text-gray-400 text-sm">
                      Loading private screenshot...
                    </p>

                  </div>

                )}

                {proofError && (

                  <div className="min-h-64 flex flex-col items-center justify-center gap-4 p-5">

                    <p
                      role="alert"
                      className="text-red-400 text-sm text-center"
                    >
                      {proofError}
                    </p>

                    <button
                      type="button"
                      onClick={() =>
                        setProofRetry(previous => previous + 1)
                      }
                      className="flex items-center gap-2 border border-gray-700 rounded-lg px-4 py-2"
                    >

                      <RefreshCw size={16} />

                      Try Again

                    </button>

                  </div>

                )}

                {proofUrl && !proofLoading && !proofError && (

                  <img
                    src={proofUrl}
                    alt="Uploaded payment proof"
                    onError={() =>
                      setProofError('Unable to display screenshot.')
                    }
                    className="block mx-auto h-auto max-w-none"
                    style={{
                      width: `${zoom * 100}%`
                    }}
                  />

                )}

              </div>

            </div>

            {/* Verification Notice */}

            <div className="px-5 pb-5">

              <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-4">

                <p className="text-yellow-400 text-sm font-medium">

                  Verify Payment Before Approval

                </p>

                <p className="text-gray-400 text-xs mt-2">

                  A screenshot alone does not confirm receipt
                  of money. Verify the transaction independently
                  before marking this payment as paid.

                </p>

              </div>

              <button
                type="button"
                onClick={closeProof}
                className="w-full border border-gray-700 rounded-lg py-3 mt-4 hover:bg-white/5"
              >

                Close Screenshot

              </button>

            </div>

          </div>

        </div>

      )}

      {/* Payment Receipt Modal */}

      {receipt && (

        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Payment Receipt"
            className="bg-[#111418] border border-gray-800 rounded-2xl p-6 w-full max-w-lg max-h-[90dvh] overflow-y-auto"
          >

            <div className="flex justify-between mb-5">

              <h2 className="text-xl font-bold">
                Payment Receipt
              </h2>

              <button
                type="button"
                onClick={() => setReceipt(null)}
                aria-label="Close receipt"
              >

                <X />

              </button>

            </div>

            {Object.entries(receipt).map(([key, value]) => (

              <div
                key={key}
                className="flex justify-between gap-4 py-2 border-b border-gray-800"
              >

                <span className="text-gray-400">

                  {key.replace(/([A-Z])/g, ' $1')}

                </span>

                <span className="text-right break-all">

                  {String(value ?? '-')}

                </span>

              </div>

            ))}

          </div>

        </div>

      )}

    </div>

  )

}

export default Payments
