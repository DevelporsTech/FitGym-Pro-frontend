
import React, { useState, useRef, useEffect } from 'react'

import {
  RefreshCw,
  Check,
  Clock,
  Wallet,
  CheckCircle,
  CalendarDays,
  UploadCloud,
  ImagePlus,
  Trash2,
  ShieldCheck,
  LoaderCircle,
  Copy,
  Smartphone,
  Landmark
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useGymData } from '../context/GymDataContext'
import useMemberData from '../context/useMemberData'
import api from '../api/axios'

const allowedImageTypes = [
  'image/jpeg',
  'image/png',
  'image/webp'
]

const maxImageSize = 5 * 1024 * 1024

function MembershipRenewal() {

  const {
    settings,
    paymentSettings,
    paymentReady,
    paymentLoading,
    paymentError,
    refreshPaymentSettings
  } = useGym()

  const {
    plans,
    loading: plansLoading,
    error: plansError
  } = useGymData()

  const {
    member,
    memberPayments,
    loading,
    syncError,
    refreshMemberData,
    refreshAll
  } = useMemberData()

  const [selectedPlan, setSelectedPlan] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submittedPayment, setSubmittedPayment] = useState(null)
  const [transactionReference, setTransactionReference] = useState('')

  const [paymentProof, setPaymentProof] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [dragging, setDragging] = useState(false)

  const fileInputRef = useRef(null)
  const submittingRef = useRef(false)

  const primaryColor = settings.primaryColor

  const activePlans = plans.filter(
    plan => plan.status === 'Active'
  )

  const plan = activePlans.find(
    item => (item.id || item._id) === selectedPlan
  )

  const pendingRenewal = memberPayments.find(
    payment => payment.status === 'Pending'
  )

  const pendingRequest = pendingRenewal || (
    submittedPayment &&
    !memberPayments.some(
      payment =>
        (payment.id || payment._id) === submittedPayment.id
    )
      ? submittedPayment
      : null
  )

  const isRenewal = memberPayments.some(
    payment => payment.status === 'Paid'
  )

  const proofRequired = paymentMethod !== 'Cash'

  const methods = [
    { name: 'Cash', icon: Wallet, available: true, number: '' },
    { name: 'JazzCash', icon: Smartphone, number: paymentSettings?.jazzCashNumber },
    { name: 'EasyPaisa', icon: Smartphone, number: paymentSettings?.easyPaisaNumber },
    {
      name: 'Bank Transfer',
      icon: Landmark,
      number: paymentSettings?.bankAccountNumber,
      bankName: paymentSettings?.bankName,
      title: paymentSettings?.bankAccountTitle
    }
  ].map(item => ({
    ...item,
    available: item.name === 'Cash' || Boolean(
      paymentReady && item.number &&
      (item.name !== 'Bank Transfer' || (item.bankName && item.title))
    )
  }))

  const selectedMethod = methods.find(item => item.name === paymentMethod)
  const methodAvailable = Boolean(selectedMethod?.available)
  const [copyMessage, setCopyMessage] = useState('')

  async function copyNumber(number) {
    try {
      await navigator.clipboard.writeText(number)
      setCopyMessage('Account number copied.')
    } catch {
      setCopyMessage('Copy unavailable. Select and copy the number manually.')
    }
  }

  useEffect(() => {
    setCopyMessage('')
  }, [paymentMethod, paymentSettings])

  // Create Image Preview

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

  // Format Currency

  function formatMoney(amount) {

    return `Rs. ${Number(amount).toLocaleString('en-PK')}`

  }

  // Validate Image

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

  // Select Image

  function selectImage(file) {

    if (submittingRef.current || !file) return

    const validationError = validateImage(file)

    if (validationError) {
      setError(validationError)
      return
    }

    setPaymentProof(file)
    setError('')

  }

  // Handle File Input

  function handleFileChange(e) {

    const file = e.target.files?.[0]

    selectImage(file)

    e.target.value = ''

  }

  // Handle Drag And Drop

  function handleDrop(e) {

    e.preventDefault()

    setDragging(false)

    if (submittingRef.current) return

    const files = e.dataTransfer.files

    if (files.length !== 1) {
      setError('Please select only one screenshot.')
      return
    }

    selectImage(files[0])

  }

  // Remove Image

  function removeImage() {

    if (submittingRef.current) return

    setPaymentProof(null)
    setImagePreview('')
    setError('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

  }

  // Change Payment Method

  function changePaymentMethod(method) {

    if (submittingRef.current) return

    if (!methods.some(item => item.name === method && item.available)) return

    if (method !== paymentMethod) {
      setPaymentMethod(method)
      setTransactionReference('')
      removeImage()
    }

  }

  // Submit Payment Request

  async function handleRenewal(e) {

    e.preventDefault()

    if (
      submittingRef.current ||
      loading ||
      plansLoading
    ) return

    setError('')
    setMessage('')

    if (!member || !plan || pendingRequest) {

      setError(
        'Select an available plan and ensure no request is pending.'
      )

      return

    }

    if (!methodAvailable) {
      setError('This payment method is unavailable. Contact the gym administrator.')
      return
    }

    if (proofRequired && !paymentProof) {

      setError(
        `Please upload your ${paymentMethod} payment screenshot.`
      )

      return

    }

    if (paymentProof) {

      const validationError = validateImage(paymentProof)

      if (validationError) {
        setError(validationError)
        return
      }

    }

    submittingRef.current = true
    setSubmitting(true)

    try {

      const formData = new FormData()

      formData.append(
        'planId',
        plan.id || plan._id
      )

      formData.append(
        'method',
        paymentMethod
      )

      formData.append(
        'transactionReference',
        paymentMethod === 'Cash'
          ? ''
          : transactionReference.trim()
      )

      if (paymentProof) {

        formData.append(
          'paymentProof',
          paymentProof
        )

      }

      const response = await api.post(
        '/payments',
        formData,
        {
          timeout: 120000
        }
      )

      const result = response.data

      if (!result.success) {

        throw new Error(
          result.message || 'Payment request failed'
        )

      }

      if (result.payment) {

        setSubmittedPayment({
          ...result.payment,
          id: result.payment._id || result.payment.id
        })

      }

      setMessage(
        'Payment request saved. Awaiting administrator approval.'
      )

      setSelectedPlan('')
      setTransactionReference('')
      setPaymentProof(null)
      setImagePreview('')
      setPaymentMethod('Cash')

      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }

      // Refresh Without Reporting A Saved Payment As Failed

      try {

        const refresh = refreshMemberData || refreshAll

        if (typeof refresh === 'function') {

          const refreshed = await refresh()

          if (refreshed === false) {

            setMessage(
              'Request saved. Payment history will refresh shortly.'
            )

          }

        }

      } catch {

        setMessage(
          'Request saved. Payment history will refresh shortly.'
        )

      }

    } catch (error) {

      setError(
        error.response?.data?.message ||
        error.message ||
        'Unable to submit payment request'
      )

    } finally {

      submittingRef.current = false
      setSubmitting(false)

    }

  }

  if (!member) {

    return (
      <p className="text-gray-400">
        Member profile unavailable.
      </p>
    )

  }

  return (

    <div className="space-y-6">

      {/* Heading */}

      <div className="flex items-center gap-3">

        <RefreshCw
          size={28}
          style={{ color: primaryColor }}
        />

        <div>

          <h2 className="text-2xl font-bold">
            {isRenewal
              ? 'Renew Membership'
              : 'Activate Membership'}
          </h2>

          <p className="text-gray-400 text-sm mt-1">
            Choose a plan and submit your payment request.
          </p>

        </div>

      </div>

      {/* Loading And Sync Errors */}

      {(loading || plansLoading) && (

        <p className="text-gray-400">
          Loading membership data...
        </p>

      )}

      {(plansError || syncError) && (

        <p
          role="alert"
          className="text-yellow-400"
        >
          {plansError || syncError}
        </p>

      )}

      {/* Success Message */}

      {message && (

        <div
          role="status"
          className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 text-green-400 rounded-xl p-4"
        >

          <CheckCircle
            size={22}
            className="shrink-0"
          />

          {message}

        </div>

      )}

      {/* Pending Payment */}

      {pendingRequest && (

        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-5">

          <div className="flex items-center gap-3 text-yellow-400">

            <Clock size={24} />

            <h3 className="font-bold text-lg">
              Payment Request Pending
            </h3>

          </div>

          <div className="space-y-2 mt-4 text-gray-300 text-sm">

            <p>
              Requested Plan: {pendingRequest.requestedPlan}
            </p>

            <p>
              Amount: {formatMoney(pendingRequest.amount)}
            </p>

            <p>
              Payment Method: {pendingRequest.method}
            </p>

            <p>
              Status: Pending
            </p>

            <div className="flex items-center gap-2">

              Payment Proof:

              {pendingRequest.hasPaymentProof ? (

                <span className="flex items-center gap-1 text-green-400">

                  <CheckCircle size={16} />

                  Uploaded

                </span>

              ) : (

                <span className="text-gray-400">
                  Not attached
                </span>

              )}

            </div>

          </div>

          <p className="text-gray-400 text-sm mt-4">
            Your gym administrator must verify your
            payment before approving your membership.
          </p>

        </div>

      )}

      {/* Membership Form */}

      {!pendingRequest &&
        ((!loading && !plansLoading) || submitting) && (

        <form
          onSubmit={handleRenewal}
          className="space-y-6"
        >

          {/* Membership Plans */}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

            {activePlans.map(item => {

              const itemId = item.id || item._id

              return (

                <button
                  type="button"
                  disabled={submitting}
                  key={itemId}
                  aria-pressed={selectedPlan === itemId}
                  onClick={() => {

                    if (selectedPlan !== itemId) {
                      removeImage()
                      setTransactionReference('')
                    }

                    setSelectedPlan(itemId)
                    setError('')

                  }}
                  className="relative text-left bg-[#111418] border rounded-xl p-6 cursor-pointer transition duration-300 hover:-translate-y-1 disabled:opacity-60 disabled:cursor-not-allowed"
                  style={{
                    borderColor:
                      selectedPlan === itemId
                        ? primaryColor
                        : '#1f2937'
                  }}
                >

                  {selectedPlan === itemId && (

                    <div
                      className="absolute top-4 right-4 w-6 h-6 rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: primaryColor
                      }}
                    >

                      <Check size={16} />

                    </div>

                  )}

                  {member.plan === item.name && (

                    <span
                      className="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-4"
                      style={{
                        backgroundColor: `${primaryColor}20`,
                        color: primaryColor
                      }}
                    >
                      Current Plan
                    </span>

                  )}

                  <h3 className="text-xl font-bold">
                    {item.name}
                  </h3>

                  <h2
                    className="text-3xl font-bold mt-4"
                    style={{ color: primaryColor }}
                  >
                    {formatMoney(item.price)}
                  </h2>

                  <div className="flex items-center gap-2 text-gray-400 text-sm mt-3">

                    <CalendarDays size={17} />

                    {item.duration} Days

                  </div>

                  <div className="border-t border-gray-800 my-5" />

                  <div className="space-y-3">

                    {(item.features || []).map(
                      (feature, index) => (

                        <div
                          key={index}
                          className="flex items-center gap-2 text-gray-300 text-sm"
                        >

                          <Check
                            size={17}
                            style={{ color: primaryColor }}
                          />

                          {feature}

                        </div>

                      )
                    )}

                  </div>

                </button>

              )

            })}

          </div>

          {activePlans.length === 0 && (

            <p className="text-gray-400">
              No membership plans are available.
            </p>

          )}

          {/* Payment Methods */}

          {plan && (

            <div className="bg-[#111418] border border-gray-800 rounded-xl p-6">

              <h3 className="text-xl font-bold mb-5">
                Select Payment Method
              </h3>

              {!paymentReady && (
                <div className="mb-4 text-sm text-yellow-400" role="status">
                  {paymentLoading ? 'Loading receiving accounts...' :
                    paymentError || 'Receiving accounts are currently unavailable.'}
                  {!paymentLoading && (
                    <button type="button" disabled={submitting}
                      onClick={() => refreshPaymentSettings().catch(() => {})}
                      className="ml-3 underline">Retry</button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {methods.map(item => (
                  <div key={item.name}
                    className="border rounded-lg p-4 min-w-0"
                    style={{
                      borderColor: paymentMethod === item.name ? primaryColor : '#374151',
                      backgroundColor: paymentMethod === item.name ? `${primaryColor}10` : 'transparent'
                    }}>
                    <button type="button"
                      disabled={submitting || !item.available}
                      aria-pressed={paymentMethod === item.name}
                      onClick={() => changePaymentMethod(item.name)}
                      className="w-full flex items-center justify-center gap-3 font-semibold disabled:opacity-50 disabled:cursor-not-allowed">
                      <item.icon size={22} />
                      {item.name}
                      {paymentMethod === item.name && item.available && <Check size={16} />}
                    </button>
                    {item.name === 'Cash' ? (
                      <p className="text-sm text-gray-400 text-center mt-3">Pay at gym reception</p>
                    ) : item.available ? (
                      <div className="mt-3 text-center space-y-2">
                        {item.bankName && <p className="text-sm text-gray-300 wrap-break-words">{item.bankName}</p>}
                        <p className="font-semibold break-all select-all" style={{ color: primaryColor }}>{item.number}</p>
                        {item.title && <p className="text-sm text-gray-400 wrap-break-words">Account title: {item.title}</p>}
                        <button type="button" disabled={submitting}
                          onClick={() => copyNumber(item.number)}
                          className="inline-flex items-center gap-2 text-xs text-gray-300 border border-gray-700 rounded-md px-3 py-2 hover:bg-white/5 disabled:opacity-50">
                          <Copy size={14} /> Copy number
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-400 text-center mt-3">
                        {paymentLoading ? 'Loading...' : 'Unavailable'}
                      </p>
                    )}
                  </div>
                ))}
              </div>
              {copyMessage && <p role="status" className="text-sm text-gray-300 mt-3">{copyMessage}</p>}
              {!methodAvailable && <p role="alert" className="text-yellow-400 text-sm mt-3">Selected method is unavailable. Contact the gym if you already paid.</p>}

              {paymentMethod !== 'Cash' && (

                <label className="block mt-5 text-sm text-gray-400">

                  Transaction Reference (Optional)

                  <input
                    type="text"
                    value={transactionReference}
                    maxLength={100}
                    disabled={submitting}
                    placeholder="Enter transaction ID"
                    onChange={e =>
                      setTransactionReference(e.target.value)
                    }
                    className="block w-full mt-2 bg-[#090b0e] border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-(--gym-primary)"
                  />

                </label>

              )}

              <p className="text-gray-400 text-sm mt-4">

                Selecting a payment method does not
                transfer money. The gym administrator
                must verify payment separately.

              </p>

            </div>

          )}

          {/* Payment Screenshot Upload */}

          {plan && (

            <div className="bg-[#111418] border border-gray-800 rounded-xl p-6">

              <div className="flex items-center gap-3 mb-2">

                <ImagePlus
                  size={24}
                  style={{ color: primaryColor }}
                />

                <h3 className="text-xl font-bold">
                  Payment Screenshot
                </h3>

              </div>

              <p className="text-gray-400 text-sm mb-5">

                {proofRequired
                  ? `Upload proof of your ${paymentMethod} payment.`
                  : 'Attach a payment screenshot if available.'
                }

                <span
                  className={`ml-2 font-medium ${
                    proofRequired
                      ? 'text-red-400'
                      : 'text-gray-500'
                  }`}
                >
                  {proofRequired ? '(Required)' : '(Optional)'}
                </span>

              </p>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                disabled={submitting}
                className="hidden"
                aria-label="Upload payment screenshot"
              />

              {/* Upload Area */}

              {!paymentProof && (

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={e => {

                    e.preventDefault()

                    if (!submitting) {
                      setDragging(true)
                    }

                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className="w-full flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 sm:p-12 transition cursor-pointer disabled:cursor-not-allowed"
                  style={{
                    borderColor:
                      dragging
                        ? primaryColor
                        : '#374151',

                    backgroundColor:
                      dragging
                        ? `${primaryColor}10`
                        : '#090b0e'
                  }}
                >

                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                    style={{
                      backgroundColor: `${primaryColor}15`
                    }}
                  >

                    <UploadCloud
                      size={32}
                      style={{ color: primaryColor }}
                    />

                  </div>

                  <span className="font-semibold text-white">

                    Click to upload or drag and drop

                  </span>

                  <span className="text-gray-400 text-sm mt-2">

                    JPG, PNG or WEBP

                  </span>

                  <span className="text-gray-500 text-xs mt-1">

                    Maximum file size: 5 MB

                  </span>

                </button>

              )}

              {/* Screenshot Preview */}

              {paymentProof && (

                <div className="bg-[#090b0e] border border-gray-800 rounded-xl overflow-hidden">

                  <div className="flex items-center justify-center p-4">

                    {imagePreview && (

                      <img
                        src={imagePreview}
                        alt="Selected payment screenshot"
                        className="max-h-80 max-w-full object-contain rounded-lg"
                      />

                    )}

                  </div>

                  <div className="border-t border-gray-800 p-4">

                    <div className="flex items-center gap-3 min-w-0">

                      <CheckCircle
                        size={22}
                        className="text-green-400 shrink-0"
                      />

                      <div className="min-w-0 flex-1">

                        <p className="text-sm font-medium truncate">

                          {paymentProof.name}

                        </p>

                        <p className="text-gray-500 text-xs mt-1">

                          {(paymentProof.size / 1024 / 1024).toFixed(2)} MB

                        </p>

                      </div>

                      <span className="text-green-400 text-xs shrink-0">

                        Ready

                      </span>

                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() =>
                          fileInputRef.current?.click()
                        }
                        className="flex items-center justify-center gap-2 border border-gray-700 hover:bg-gray-800 rounded-lg py-2.5 text-sm transition disabled:opacity-50"
                      >

                        <ImagePlus size={17} />

                        Replace Image

                      </button>

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={removeImage}
                        className="flex items-center justify-center gap-2 border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-lg py-2.5 text-sm transition disabled:opacity-50"
                      >

                        <Trash2 size={17} />

                        Remove Image

                      </button>

                    </div>

                  </div>

                </div>

              )}

              {/* Privacy Notice */}

              <div className="flex items-start gap-3 bg-green-500/5 border border-green-500/20 rounded-lg p-3 mt-5">

                <ShieldCheck
                  size={21}
                  className="text-green-400 shrink-0"
                />

                <div>

                  <p className="text-green-400 text-sm font-medium">
                    Private Payment Proof
                  </p>

                  <p className="text-gray-400 text-xs mt-1">

                    Only you and authorized gym administrators
                    should have access to your screenshot.
                    Hide unrelated personal or financial
                    information before uploading.

                  </p>

                </div>

              </div>

            </div>

          )}

          {/* Payment Summary */}

          {plan && (

            <div className="bg-[#111418] border border-gray-800 rounded-xl p-6">

              <h3 className="text-xl font-bold mb-5">
                Payment Summary
              </h3>

              <div className="space-y-4">

                <div className="flex justify-between gap-4">

                  <span className="text-gray-400">
                    Selected Plan
                  </span>

                  <span className="font-semibold">
                    {plan.name}
                  </span>

                </div>

                <div className="flex justify-between gap-4">

                  <span className="text-gray-400">
                    Membership Duration
                  </span>

                  <span>
                    {plan.duration} Days
                  </span>

                </div>

                <div className="flex justify-between gap-4">

                  <span className="text-gray-400">
                    Payment Method
                  </span>

                  <span>
                    {paymentMethod}
                  </span>

                </div>

                <div className="flex justify-between gap-4">

                  <span className="text-gray-400">
                    Payment Screenshot
                  </span>

                  {paymentProof ? (

                    <span className="flex items-center gap-1 text-green-400">

                      <CheckCircle size={16} />

                      Attached

                    </span>

                  ) : (

                    <span
                      className={
                        proofRequired
                          ? 'text-red-400'
                          : 'text-gray-400'
                      }
                    >

                      {proofRequired
                        ? 'Required'
                        : 'Optional'}

                    </span>

                  )}

                </div>

                <div className="border-t border-gray-800" />

                <div className="flex justify-between items-center">

                  <span className="font-bold">
                    Total Amount
                  </span>

                  <h2
                    className="text-2xl font-bold"
                    style={{ color: primaryColor }}
                  >

                    {formatMoney(plan.price)}

                  </h2>

                </div>

              </div>

              {/* Error Message */}

              {error && (

                <div
                  role="alert"
                  className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 mt-5 text-sm"
                >

                  {error}

                </div>

              )}

              {/* Submit Button */}

              <button
                type="submit"
                disabled={
                  submitting ||
                  loading ||
                  plansLoading ||
                   !methodAvailable ||
                  (proofRequired && !paymentProof)
                }
                className="w-full flex items-center justify-center gap-3 py-3.5 rounded-lg font-semibold mt-6 cursor-pointer hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition"
                style={{
                  backgroundColor: primaryColor
                }}
              >

                {submitting ? (

                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />

                ) : (

                  <RefreshCw size={20} />

                )}

                {submitting
                  ? paymentProof
                    ? 'Uploading Payment Proof...'
                    : 'Submitting Payment...'
                  : 'Submit Payment Request'
                }

              </button>

              <p className="text-gray-500 text-xs text-center mt-4">

                Your membership will update after
                administrator approval.

              </p>

            </div>

          )}

          {error && !plan && (

            <p
              role="alert"
              className="text-red-400 text-sm"
            >

              {error}

            </p>

          )}

        </form>

      )}

    </div>

  )

}
export default MembershipRenewal
