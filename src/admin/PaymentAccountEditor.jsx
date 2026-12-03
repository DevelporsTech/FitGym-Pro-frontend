import React, { useState, useEffect, useRef } from 'react'

import {
  Wallet,
  Smartphone,
  Landmark,
  Save,
  RefreshCw,
  LoaderCircle,
  AlertCircle,
  CheckCircle
} from 'lucide-react'

import {
  useGym,
  defaultPaymentSettings
} from '../context/GymContext'

import { useToast } from '../context/ToastContext'

function PaymentAccountEditor() {

  const {
    paymentSettings,
    savePaymentSettings,
    refreshPaymentSettings,
    paymentReady,
    paymentLoading,
    paymentSaving,
    paymentError
  } = useGym()

  const { showToast } = useToast()

  const [formData, setFormData] = useState({
    ...defaultPaymentSettings
  })

  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)

  const dirty = useRef(false)
  const lock = useRef(false)

  const busy = working || paymentSaving

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-700 rounded-lg px-4 py-3 text-white outline-none focus:border-(--gym-primary) transition disabled:opacity-50'

  const labelStyle =
    'block text-gray-300 text-sm font-medium mb-2'


  // Synchronize Payment Settings

  useEffect(() => {

    if (paymentReady && !dirty.current) {

      setFormData({
        ...paymentSettings
      })

    }

  }, [paymentSettings, paymentReady])


  // Handle Input Changes

  function handleChange(e) {

    const { name, value } = e.target

    dirty.current = true

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))

    setError('')

  }


  // Save Payment Details

  async function handleSubmit(e) {

    e.preventDefault()

    if (busy || lock.current || !paymentReady) return

    const mobileRegex = /^(?:03\d{9}|\+923\d{9})$/

    const data = {

      jazzCashNumber:
        formData.jazzCashNumber.replace(/[\s-]/g, ''),

      easyPaisaNumber:
        formData.easyPaisaNumber.replace(/[\s-]/g, ''),

      bankName:
        formData.bankName.trim(),

      bankAccountNumber:
        formData.bankAccountNumber
          .replace(/[\s-]/g, '')
          .toUpperCase(),

      bankAccountTitle:
        formData.bankAccountTitle.trim()

    }

    if (
      data.jazzCashNumber &&
      !mobileRegex.test(data.jazzCashNumber)
    ) {

      setError('Enter a valid JazzCash number')
      return

    }

    if (
      data.easyPaisaNumber &&
      !mobileRegex.test(data.easyPaisaNumber)
    ) {

      setError('Enter a valid EasyPaisa number')
      return

    }

    const bankFields = [
      data.bankName,
      data.bankAccountNumber,
      data.bankAccountTitle
    ]

    if (
      bankFields.some(Boolean) &&
      !bankFields.every(Boolean)
    ) {

      setError('Complete all bank account fields')
      return

    }

    if (
      data.bankAccountNumber &&
      !/^[A-Z0-9]{6,34}$/.test(data.bankAccountNumber)
    ) {

      setError('Enter a valid bank account number')
      return

    }

    const confirmed = window.confirm(
      'Confirm that these receiving accounts belong to your gym. Save payment details for all members?'
    )

    if (!confirmed) return

    lock.current = true
    setWorking(true)
    setError('')

    try {

      const result = await savePaymentSettings(data)

      if (!result) {

        throw new Error('Payment settings were not saved')

      }

      dirty.current = false

      setFormData({
        ...result
      })

      showToast(
        'Payment account details saved successfully.',
        'success'
      )

    } catch (err) {

      const message =
        err.response?.data?.message ||
        err.message ||
        'Failed to save payment details'

      setError(message)

      showToast(message, 'error')

    } finally {

      lock.current = false
      setWorking(false)

    }

  }


  // Refresh Payment Details

  async function handleRefresh() {

    if (busy || lock.current || paymentLoading) return

    if (
      dirty.current &&
      !window.confirm('Discard unsaved payment changes?')
    ) {

      return

    }

    lock.current = true
    setWorking(true)
    setError('')

    try {

      const result = await refreshPaymentSettings()

      if (!result) {

        throw new Error('Unable to refresh payment details')

      }

      dirty.current = false

      setFormData({
        ...result
      })

      showToast(
        'Payment details refreshed.',
        'success'
      )

    } catch (err) {

      const message =
        err.response?.data?.message ||
        err.message ||
        'Unable to refresh payment details'

      setError(message)

      showToast(message, 'error')

    } finally {

      lock.current = false
      setWorking(false)

    }

  }


  // Render Payment Account Status

  function renderStatus(configured) {

    return configured ? (

      <span className="flex items-center gap-1 text-xs text-green-400">

        <CheckCircle size={14} />

        Configured

      </span>

    ) : (

      <span className="text-xs text-gray-400">

        Not Configured

      </span>

    )

  }


  return (

    <form
      onSubmit={handleSubmit}
      className="bg-[#111418] border border-gray-800 rounded-xl p-5 md:p-6 space-y-6"
    >

      {/* Section Heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div className="flex items-center gap-3">

          <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-(--gym-primary)">

            <Wallet size={25} />

          </div>

          <div>

            <h2 className="text-xl font-bold">

              Payment Account Management

            </h2>

            <p className="text-sm text-gray-400 mt-1">

              Manage receiving accounts for gym members.

            </p>

          </div>

        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={busy || paymentLoading}
          className="flex items-center gap-2 border border-gray-700 rounded-lg px-4 py-2 hover:bg-white/5 disabled:opacity-50"
        >

          <RefreshCw
            size={17}
            className={paymentLoading ? 'animate-spin' : ''}
          />

          Refresh

        </button>

      </div>


      {/* Loading Message */}

      {paymentLoading && !paymentReady && (

        <div className="flex items-center gap-3 text-gray-400">

          <LoaderCircle
            size={20}
            className="animate-spin"
          />

          Loading payment details...

        </div>

      )}


      <fieldset
        disabled={busy || !paymentReady}
        className="space-y-5 min-w-0"
      >

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* JazzCash */}

          <div className="bg-[#090b0e] border border-gray-800 rounded-xl p-5">

            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">

              <div className="flex items-center gap-3">

                <div className="w-10 h-10 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center">

                  <Smartphone size={22} />

                </div>

                <h3 className="font-bold">

                  JazzCash

                </h3>

              </div>

              {renderStatus(
                Boolean(paymentReady && paymentSettings.jazzCashNumber)
              )}

            </div>

            <label
              htmlFor="jazzCashNumber"
              className={labelStyle}
            >

              JazzCash Number

            </label>

            <input
              id="jazzCashNumber"
              type="tel"
              name="jazzCashNumber"
              value={formData.jazzCashNumber}
              onChange={handleChange}
              placeholder="03XX-XXXXXXX"
              maxLength={20}
              className={inputStyle}
            />

            <p className="text-xs text-gray-400 mt-3">

              Enter the gym's JazzCash receiving number.

            </p>

          </div>


          {/* EasyPaisa */}

          <div className="bg-[#090b0e] border border-gray-800 rounded-xl p-5">

            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">

              <div className="flex items-center gap-3">

                <div className="w-10 h-10 rounded-lg bg-green-500/10 text-green-400 flex items-center justify-center">

                  <Smartphone size={22} />

                </div>

                <h3 className="font-bold">

                  EasyPaisa

                </h3>

              </div>

              {renderStatus(
                Boolean(paymentReady && paymentSettings.easyPaisaNumber)
              )}

            </div>

            <label
              htmlFor="easyPaisaNumber"
              className={labelStyle}
            >

              EasyPaisa Number

            </label>

            <input
              id="easyPaisaNumber"
              type="tel"
              name="easyPaisaNumber"
              value={formData.easyPaisaNumber}
              onChange={handleChange}
              placeholder="03XX-XXXXXXX"
              maxLength={20}
              className={inputStyle}
            />

            <p className="text-xs text-gray-400 mt-3">

              Enter the gym's EasyPaisa receiving number.

            </p>

          </div>

        </div>


        {/* Bank Transfer */}

        <div className="bg-[#090b0e] border border-gray-800 rounded-xl p-5">

          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">

            <div className="flex items-center gap-3">

              <div className="w-10 h-10 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">

                <Landmark size={22} />

              </div>

              <h3 className="font-bold">

                Bank Transfer

              </h3>

            </div>

            {renderStatus(
              Boolean(
                paymentReady &&
                paymentSettings.bankName &&
                paymentSettings.bankAccountNumber &&
                paymentSettings.bankAccountTitle
              )
            )}

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <div>

              <label
                htmlFor="bankName"
                className={labelStyle}
              >

                Bank Name

              </label>

              <input
                id="bankName"
                type="text"
                name="bankName"
                value={formData.bankName}
                onChange={handleChange}
                placeholder="Enter bank name"
                maxLength={100}
                className={inputStyle}
              />

            </div>

            <div>

              <label
                htmlFor="bankAccountTitle"
                className={labelStyle}
              >

                Account Title

              </label>

              <input
                id="bankAccountTitle"
                type="text"
                name="bankAccountTitle"
                value={formData.bankAccountTitle}
                onChange={handleChange}
                placeholder="Enter account holder name"
                maxLength={100}
                className={inputStyle}
              />

            </div>

            <div className="md:col-span-2">

              <label
                htmlFor="bankAccountNumber"
                className={labelStyle}
              >

                Account Number / IBAN

              </label>

              <input
                id="bankAccountNumber"
                type="text"
                name="bankAccountNumber"
                value={formData.bankAccountNumber}
                onChange={handleChange}
                placeholder="Enter account number or IBAN"
                maxLength={34}
                className={inputStyle}
              />

            </div>

          </div>

        </div>


        {/* Information */}

        <div className="flex items-start gap-3 bg-blue-500/5 border border-blue-500/20 rounded-xl p-4">

          <AlertCircle
            size={20}
            className="text-blue-400 shrink-0"
          />

          <div>

            <p className="text-sm font-semibold text-blue-400">

              Payment Information

            </p>

            <p className="text-sm text-gray-400 mt-1">

              These details will be displayed to authenticated
              gym members. Leave a payment method empty
              to mark it unavailable.

            </p>

            <p className="text-sm text-gray-400 mt-2">

              Only enter authorized gym receiving accounts.
              Never enter passwords, PINs or OTP codes.

            </p>

          </div>

        </div>


        {/* Save Button */}

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-t border-gray-800 pt-5">

          <div>

            <h3 className="font-bold">

              Save Payment Details

            </h3>

            <p className="text-sm text-gray-400 mt-1">

              Update receiving accounts for gym members.

            </p>

          </div>

          <button
            type="submit"
            disabled={busy || !paymentReady}
            className="flex items-center justify-center gap-2 bg-(--gym-primary) text-white rounded-lg px-6 py-3 font-semibold hover:opacity-90 transition disabled:opacity-50"
          >

            {busy ? (

              <LoaderCircle
                size={19}
                className="animate-spin"
              />

            ) : (

              <Save size={19} />

            )}

            {busy ? 'Saving...' : 'Save Payment Details'}

          </button>

        </div>

      </fieldset>


      {/* Error Message */}

      {(error || paymentError) && (

        <div
          role="alert"
          className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4"
        >

          <AlertCircle
            size={21}
            className="text-red-400 shrink-0"
          />

          <p className="text-sm text-red-400">

            {error || paymentError}

          </p>

        </div>

      )}

    </form>

  )

}

export default PaymentAccountEditor