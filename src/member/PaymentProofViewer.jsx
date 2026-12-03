
import React, { useState, useEffect } from 'react'

import {
  Eye,
  X,
  ShieldCheck,
  LoaderCircle,
  RefreshCw,
  ZoomIn,
  ZoomOut
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import api from '../api/axios'

function PaymentProofViewer({ payment, onClose }) {

  const { settings } = useGym()

  const primaryColor = settings.primaryColor

  const [imageUrl, setImageUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [retry, setRetry] = useState(0)

  const paymentId = payment._id || payment.id

  // Fetch Private Payment Screenshot

  useEffect(() => {

    const controller = new AbortController()

    let active = true
    let objectUrl = ''

    async function loadProof() {

      setLoading(true)
      setError('')
      setImageUrl('')

      try {

        const response = await api.get(
          `/payments/${paymentId}/proof`,
          {
            responseType: 'blob',
            signal: controller.signal,
            timeout: 30000
          }
        )

        if (!active) return

        const image = response.data

        const allowedTypes = [
          'image/jpeg',
          'image/png',
          'image/webp'
        ]

        if (
          !(image instanceof Blob) ||
          !allowedTypes.includes(image.type) ||
          image.size === 0 ||
          image.size > 5 * 1024 * 1024
        ) {

          throw new Error('Invalid payment screenshot')

        }

        objectUrl = URL.createObjectURL(image)

        setImageUrl(objectUrl)

      } catch (error) {

        if (!active || controller.signal.aborted) return

        setError(
          'Unable to load payment screenshot. Please try again.'
        )

      } finally {

        if (active) {
          setLoading(false)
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

  }, [paymentId, retry])

  // Close With Escape Key

  useEffect(() => {

    function handleKeyDown(e) {

      if (e.key === 'Escape') {
        onClose()
      }

    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {

      window.removeEventListener(
        'keydown',
        handleKeyDown
      )

    }

  }, [onClose])

  function formatMoney(amount) {

    return `Rs. ${Number(amount || 0).toLocaleString('en-PK')}`

  }

  return (

    <div className="fixed inset-0 z-60 bg-black/90 flex items-center justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Payment Screenshot"
        className="bg-[#111418] border border-gray-800 rounded-2xl w-full max-w-4xl max-h-[92dvh] overflow-y-auto"
      >

        {/* Modal Header */}

        <div className="flex items-center justify-between gap-4 p-5 border-b border-gray-800">

          <div>

            <div className="flex items-center gap-3">

              <ShieldCheck
                size={25}
                style={{ color: primaryColor }}
              />

              <h2 className="text-xl font-bold">

                Payment Screenshot

              </h2>

            </div>

            <p className="text-gray-400 text-sm mt-2">

              Your uploaded payment proof

            </p>

          </div>

          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Close payment screenshot"
            className="text-gray-400 hover:text-white"
          >

            <X size={25} />

          </button>

        </div>

        {/* Payment Details */}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-5">

          <div>

            <p className="text-gray-500 text-xs">
              Membership Plan
            </p>

            <p className="font-semibold mt-1">
              {payment.requestedPlan || '-'}
            </p>

          </div>

          <div>

            <p className="text-gray-500 text-xs">
              Amount
            </p>

            <p
              className="font-bold mt-1"
              style={{ color: primaryColor }}
            >

              {formatMoney(payment.amount)}

            </p>

          </div>

          <div>

            <p className="text-gray-500 text-xs">
              Payment Method
            </p>

            <p className="font-semibold mt-1">

              {payment.method}

            </p>

          </div>

          <div>

            <p className="text-gray-500 text-xs">
              Status
            </p>

            <p
              className={`font-semibold mt-1 ${
                payment.status === 'Paid'
                  ? 'text-green-400'
                  : payment.status === 'Rejected'
                    ? 'text-red-400'
                    : 'text-yellow-400'
              }`}
            >

              {payment.status}

            </p>

          </div>

        </div>

        {/* Transaction Reference */}

        {payment.transactionReference && (

          <div className="px-5 pb-4">

            <p className="text-gray-500 text-xs">

              Transaction Reference

            </p>

            <p className="text-sm mt-1 break-all">

              {payment.transactionReference}

            </p>

          </div>

        )}

        {/* Zoom Controls */}

        {imageUrl && !error && !loading && (

          <div className="flex items-center justify-center gap-4 border-y border-gray-800 p-3">

            <button
              type="button"
              disabled={zoom <= 1}
              aria-label="Zoom out"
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
              disabled={zoom >= 3}
              aria-label="Zoom in"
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

        {/* Screenshot Preview */}

        <div className="p-4">

          <div className="bg-[#090b0e] border border-gray-800 rounded-xl min-h-64 max-h-[50dvh] overflow-auto">

            {loading && (

              <div className="min-h-64 flex flex-col items-center justify-center gap-4">

                <LoaderCircle
                  size={36}
                  className="animate-spin"
                  style={{ color: primaryColor }}
                />

                <p className="text-gray-400 text-sm">

                  Loading payment screenshot...

                </p>

              </div>

            )}

            {error && (

              <div className="min-h-64 flex flex-col items-center justify-center gap-4 p-5">

                <p
                  role="alert"
                  className="text-red-400 text-sm text-center"
                >

                  {error}

                </p>

                <button
                  type="button"
                  onClick={() => {

                    setZoom(1)
                    setRetry(previous => previous + 1)

                  }}
                  className="flex items-center gap-2 border border-gray-700 rounded-lg px-4 py-2 hover:bg-white/5"
                >

                  <RefreshCw size={17} />

                  Try Again

                </button>

              </div>

            )}

            {imageUrl && !loading && !error && (

              <img
                src={imageUrl}
                alt="Your uploaded payment screenshot"
                onError={() =>
                  setError('Unable to display screenshot.')
                }
                className="block mx-auto h-auto max-w-none"
                style={{
                  width: `${zoom * 100}%`
                }}
              />

            )}

          </div>

        </div>

        {/* Rejection Reason */}

        {payment.status === 'Rejected' &&
          payment.rejectionReason && (

          <div className="mx-5 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg p-4">

            <p className="text-red-400 font-semibold text-sm">

              Rejection Reason

            </p>

            <p className="text-gray-300 text-sm mt-2 wrap-break-words">

              {payment.rejectionReason}

            </p>

          </div>

        )}

        {/* Privacy Notice */}

        <div className="px-5 pb-5">

          <div className="flex items-start gap-3 bg-green-500/5 border border-green-500/20 rounded-lg p-4">

            <ShieldCheck
              size={22}
              className="text-green-400 shrink-0"
            />

            <div>

              <p className="text-green-400 font-medium text-sm">

                Protected Payment Screenshot

              </p>

              <p className="text-gray-400 text-xs mt-1">

                Access is intended for you and authorized
                gym administrators only.

              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 rounded-lg py-3 mt-5 font-semibold hover:opacity-90"
            style={{ backgroundColor: primaryColor }}
          >

            Close Screenshot

          </button>

        </div>

      </div>

    </div>

  )

}

export default PaymentProofViewer
