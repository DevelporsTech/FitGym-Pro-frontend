import React, { useState, useEffect, useRef } from 'react'

import {
  Dumbbell,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  KeyRound,
  CheckCircle,
  AlertCircle,
  LoaderCircle,
  RefreshCw,
  Check
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import api from '../api/axios'


function ForgotPassword({ setPage }) {

  const { settings } = useGym()

  const primaryColor = settings.primaryColor || '#f97316'

  const [step, setStep] = useState(1)

  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [resetToken, setResetToken] = useState('')

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [resendUntil, setResendUntil] = useState(0)
  const [countdown, setCountdown] = useState(0)

  const requestLock = useRef(false)

  const steps = [
    'Email',
    'Verify',
    'Reset'
  ]

  const inputClass =
    'w-full bg-[#090b0e] border border-gray-800 rounded-lg pl-12 pr-4 py-3.5 text-white outline-none focus:border-orange-500 transition-colors disabled:opacity-60'

  const buttonClass =
    'w-full text-white font-bold py-3.5 rounded-lg flex items-center justify-center gap-3 cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed'


  // Resend Countdown

  useEffect(() => {

    function updateCountdown() {

      setCountdown(
        Math.max(
          0,
          Math.ceil((resendUntil - Date.now()) / 1000)
        )
      )

    }

    updateCountdown()

    if (!resendUntil) return

    const timer = setInterval(updateCountdown, 1000)

    return () => clearInterval(timer)

  }, [resendUntil])


  // API Error Handler

  function getErrorMessage(error, fallback) {

    if (error.response?.status === 429) {

      return 'Too many requests. Please wait before trying again.'

    }

    return (
      error.response?.data?.message ||
      fallback
    )

  }


  // Send Verification Code

  async function sendOtp() {

    if (requestLock.current) return

    const normalizedEmail = email.trim().toLowerCase()

    setError('')
    setMessage('')

    if (
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {

      setError('Please enter a valid email address')

      return

    }

    requestLock.current = true

    setLoading(true)

    try {

      const response = await api.post(
        '/auth/forgot-password',
        {
          email: normalizedEmail
        },
        {
          timeout: 60000
        }
      )

      if (!response.data.success) {

        setError(
          response.data.message ||
          'Unable to request verification code'
        )

        return

      }

      setEmail(normalizedEmail)
      setOtp('')
      setResetToken('')

      setResendUntil(Date.now() + 60000)

      setCountdown(60)

      setStep(2)

      setMessage(
        'If your account exists, a verification code will be sent to your email.'
      )

    } catch (error) {

      setError(
        getErrorMessage(
          error,
          'Unable to send verification code. Please try again.'
        )
      )

    } finally {

      requestLock.current = false

      setLoading(false)

    }

  }


  // Submit Email

  async function handleSendOtp(e) {

    e.preventDefault()

    await sendOtp()

  }


  // Resend Verification Code

  async function handleResendOtp() {

    if (loading || countdown > 0) return

    await sendOtp()

  }


  // Verify OTP

  async function handleVerifyOtp(e) {

    e.preventDefault()

    if (requestLock.current) return

    setError('')
    setMessage('')

    if (!/^\d{6}$/.test(otp)) {

      setError('Please enter a valid six-digit verification code')

      return

    }

    requestLock.current = true

    setLoading(true)

    try {

      const response = await api.post(
        '/auth/verify-reset-otp',
        {
          email,
          otp
        }
      )

      if (
        !response.data.success ||
        typeof response.data.resetToken !== 'string' ||
        !/^[a-f0-9]{64}$/.test(response.data.resetToken)
      ) {

        setError(
          response.data.message ||
          'Unable to verify OTP'
        )

        return

      }

      setResetToken(response.data.resetToken)

      setOtp('')

      setStep(3)

      setMessage(
        'Email verified. You can now create a new password.'
      )

    } catch (error) {

      setError(
        getErrorMessage(
          error,
          'Invalid or expired verification code'
        )
      )

    } finally {

      requestLock.current = false

      setLoading(false)

    }

  }


  // Reset Password

  async function handleResetPassword(e) {

    e.preventDefault()

    if (requestLock.current) return

    setError('')
    setMessage('')

    if (newPassword.length < 12) {

      setError(
        'Password must contain at least 12 characters'
      )

      return

    }

    if (new TextEncoder().encode(newPassword).length > 72) {

      setError(
        'Password must not exceed 72 bytes'
      )

      return

    }

    if (newPassword !== confirmPassword) {

      setError('Passwords do not match')

      return

    }

    if (!resetToken) {

      setError(
        'Your reset session is invalid. Please start again.'
      )

      return

    }

    requestLock.current = true

    setLoading(true)

    try {

      const response = await api.post(
        '/auth/reset-password',
        {
          email,
          resetToken,
          newPassword,
          confirmPassword
        },
        {
          timeout: 30000
        }
      )

      if (!response.data.success) {

        setError(
          response.data.message ||
          'Unable to reset password'
        )

        return

      }

      setNewPassword('')
      setConfirmPassword('')
      setResetToken('')
      setOtp('')
      setEmail('')

      setShowPassword(false)
      setShowConfirmPassword(false)

      setMessage('')

      setStep(4)

    } catch (error) {

      setError(
        getErrorMessage(
          error,
          'Unable to reset password. Please try again.'
        )
      )

    } finally {

      requestLock.current = false

      setLoading(false)

    }

  }


  // Start Again

  function restartProcess() {

    if (requestLock.current) return

    setStep(1)

    setOtp('')
    setResetToken('')
    setNewPassword('')
    setConfirmPassword('')

    setShowPassword(false)
    setShowConfirmPassword(false)

    setError('')
    setMessage('')

  }


  // Page Content

  const pageTitles = {
    1: 'Forgot Password?',
    2: 'Verify Your Email',
    3: 'Reset Password',
    4: 'Password Updated!'
  }

  const pageDescriptions = {
    1: 'Enter your registered email to recover your account.',
    2: 'Enter the six-digit verification code sent to your email.',
    3: 'Create a new secure password for your account.',
    4: 'Your password has been successfully changed.'
  }


  return (

    <section className="min-h-screen bg-[#090b0e] flex items-center justify-center px-4 py-12 relative overflow-hidden">

      {/* Background Glow */}

      <div
        className="absolute top-0 left-0 w-72 h-72 rounded-full blur-[150px] opacity-10 pointer-events-none"
        style={{
          backgroundColor: primaryColor
        }}
      />

      <div
        className="absolute bottom-0 right-0 w-72 h-72 rounded-full blur-[150px] opacity-10 pointer-events-none"
        style={{
          backgroundColor: primaryColor
        }}
      />


      {/* Main Card */}

      <div className="relative w-full max-w-md bg-[#111418] border border-gray-800 rounded-2xl p-6 md:p-8 shadow-2xl">

        <button
          type="button"
          disabled={loading}
          onClick={() => setPage('login')}
          className="flex items-center gap-2 text-gray-400 hover:text-white text-sm mb-8 cursor-pointer disabled:opacity-50"
        >

          <ArrowLeft size={18} />

          Back to Login

        </button>


        {/* Gym Branding */}

        <div className="text-center mb-7">

          <div
            className="w-20 h-20 mx-auto rounded-2xl flex items-center justify-center mb-5 overflow-hidden"
            style={{
              backgroundColor: primaryColor
            }}
          >

            {settings.logo ? (

              <img
                src={settings.logo}
                alt="Gym Logo"
                className="w-full h-full object-contain p-2"
              />

            ) : (

              <Dumbbell
                size={42}
                className="text-white"
              />

            )}

          </div>

          <h2
            className="text-xl font-black uppercase mb-3"
            style={{
              color: primaryColor
            }}
          >

            {settings.gymName}

          </h2>

          <h1 className="text-3xl font-bold text-white">

            {pageTitles[step]}

          </h1>

          <p className="text-gray-400 mt-2 text-sm leading-relaxed">

            {pageDescriptions[step]}

          </p>

        </div>


        {/* Progress Steps */}

        <div className="flex items-start mb-8">

          {steps.map((item, index) => {

            const stepNumber = index + 1

            const completed = step > stepNumber

            const active = step === stepNumber

            return (

              <React.Fragment key={item}>

                <div
                  className="flex flex-col items-center flex-1"
                  aria-current={active ? 'step' : undefined}
                >

                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${
                      completed || active
                        ? 'text-white'
                        : 'bg-[#090b0e] border border-gray-800 text-gray-500'
                    }`}
                    style={
                      completed || active
                        ? {
                            backgroundColor: primaryColor
                          }
                        : {}
                    }
                  >

                    {completed ? (

                      <Check size={18} />

                    ) : (

                      stepNumber

                    )}

                  </div>

                  <span className={`text-xs mt-2 ${
                    completed || active
                      ? 'text-white'
                      : 'text-gray-500'
                  }`}>

                    {item}

                  </span>

                </div>

                {index < steps.length - 1 && (

                  <div
                    className="flex-1 h-0.5 mt-18px bg-gray-800"
                    style={
                      completed
                        ? {
                            backgroundColor: primaryColor
                          }
                        : {}
                    }
                  />

                )}

              </React.Fragment>

            )

          })}

        </div>


        {/* Error Message */}

        {error && (

          <div
            role="alert"
            className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg p-3 text-sm mb-5"
          >

            <AlertCircle
              size={19}
              className="shrink-0 mt-0.5"
            />

            <span>{error}</span>

          </div>

        )}


        {/* Success Message */}

        {message && (

          <div
            role="status"
            className="flex items-start gap-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-lg p-3 text-sm mb-5"
          >

            <CheckCircle
              size={19}
              className="shrink-0 mt-0.5"
            />

            <span>{message}</span>

          </div>

        )}


        {/* STEP 1: Enter Email */}

        {step === 1 && (

          <form
            onSubmit={handleSendOtp}
            className="space-y-5"
          >

            <div>

              <label
                htmlFor="reset-email"
                className="block text-gray-300 text-sm font-medium mb-2"
              >

                Email Address

              </label>

              <div className="relative">

                <Mail
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />

                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  disabled={loading}
                  onChange={e => {
                    setEmail(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter your registered email"
                  autoComplete="email"
                  maxLength={254}
                  className={inputClass}
                  required
                />

              </div>

            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                backgroundColor: primaryColor
              }}
              className={buttonClass}
            >

              {loading ? (

                <>

                  <LoaderCircle
                    size={20}
                    className="animate-spin"
                  />

                  Sending Code...

                </>

              ) : (

                <>

                  Send Verification Code

                  <ArrowRight size={20} />

                </>

              )}

            </button>

          </form>

        )}


        {/* STEP 2: Verify OTP */}

        {step === 2 && (

          <form
            onSubmit={handleVerifyOtp}
            className="space-y-5"
          >

            <div className="bg-[#090b0e] border border-gray-800 rounded-lg p-3 flex items-center gap-3">

              <Mail
                size={19}
                className="text-gray-500 shrink-0"
              />

              <span className="text-gray-300 text-sm break-all">

                {email}

              </span>

            </div>

            <div>

              <label
                htmlFor="reset-otp"
                className="block text-gray-300 text-sm font-medium mb-2"
              >

                Verification Code

              </label>

              <input
                id="reset-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                disabled={loading}
                onChange={e => {

                  setOtp(
                    e.target.value
                      .replace(/\D/g, '')
                      .slice(0, 6)
                  )

                  setError('')

                }}
                placeholder="000000"
                className="w-full bg-[#090b0e] border border-gray-800 rounded-xl py-4 px-3 text-white text-center text-3xl font-bold tracking-[0.4em] outline-none focus:border-orange-500 transition-colors"
                required
              />

              <p className="text-gray-500 text-xs mt-3 text-center">

                Verification code expires after 5 minutes.

              </p>

            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              style={{
                backgroundColor: primaryColor
              }}
              className={buttonClass}
            >

              {loading ? (

                <LoaderCircle
                  size={20}
                  className="animate-spin"
                />

              ) : (

                <ShieldCheck size={21} />

              )}

              {loading
                ? 'Please Wait...'
                : 'Verify Code'
              }

            </button>

            <div className="text-center">

              <p className="text-gray-400 text-sm mb-2">

                Didn't receive the code?

              </p>

              <button
                type="button"
                disabled={loading || countdown > 0}
                onClick={handleResendOtp}
                style={{
                  color: countdown > 0
                    ? '#6b7280'
                    : primaryColor
                }}
                className="inline-flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer disabled:cursor-not-allowed"
              >

                <RefreshCw size={15} />

                {countdown > 0
                  ? `Resend in ${countdown}s`
                  : 'Resend Verification Code'
                }

              </button>

            </div>

            <button
              type="button"
              disabled={loading}
              onClick={restartProcess}
              className="w-full text-gray-400 hover:text-white text-sm cursor-pointer"
            >

              Change Email Address

            </button>

          </form>

        )}


        {/* STEP 3: Create New Password */}

        {step === 3 && (

          <form
            onSubmit={handleResetPassword}
            className="space-y-5"
          >

            <div>

              <label
                htmlFor="new-password"
                className="block text-gray-300 text-sm font-medium mb-2"
              >

                New Password

              </label>

              <div className="relative">

                <Lock
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />

                <input
                  id="new-password"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  disabled={loading}
                  onChange={e => {
                    setNewPassword(e.target.value)
                    setError('')
                  }}
                  placeholder="Create a new password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={72}
                  className={`${inputClass} pr-12`}
                  required
                />

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword
                      ? 'Hide password'
                      : 'Show password'
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
                >

                  {showPassword ? (

                    <EyeOff size={20} />

                  ) : (

                    <Eye size={20} />

                  )}

                </button>

              </div>

            </div>


            {/* Confirm Password */}

            <div>

              <label
                htmlFor="confirm-password"
                className="block text-gray-300 text-sm font-medium mb-2"
              >

                Confirm Password

              </label>

              <div className="relative">

                <Lock
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
                />

                <input
                  id="confirm-password"
                  type={
                    showConfirmPassword
                      ? 'text'
                      : 'password'
                  }
                  value={confirmPassword}
                  disabled={loading}
                  onChange={e => {
                    setConfirmPassword(e.target.value)
                    setError('')
                  }}
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                  minLength={12}
                  maxLength={72}
                  className={`${inputClass} pr-12`}
                  required
                />

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword
                      ? 'Hide confirmation password'
                      : 'Show confirmation password'
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
                >

                  {showConfirmPassword ? (

                    <EyeOff size={20} />

                  ) : (

                    <Eye size={20} />

                  )}

                </button>

              </div>

            </div>


            {/* Password Requirements */}

            <div className="bg-[#090b0e] border border-gray-800 rounded-lg p-4">

              <h3 className="text-gray-300 text-sm font-semibold mb-3">

                Password Requirements

              </h3>

              <div className="space-y-2">

                <div className={`flex items-center gap-2 text-xs ${
                  newPassword.length >= 12
                    ? 'text-green-400'
                    : 'text-gray-500'
                }`}>

                  <CheckCircle size={15} />

                  At least 12 characters

                </div>

                <div className={`flex items-center gap-2 text-xs ${
                  newPassword &&
                  new TextEncoder().encode(newPassword).length <= 72
                    ? 'text-green-400'
                    : 'text-gray-500'
                }`}>

                  <CheckCircle size={15} />

                  Maximum 72 bytes

                </div>

                <div className={`flex items-center gap-2 text-xs ${
                  newPassword &&
                  newPassword === confirmPassword
                    ? 'text-green-400'
                    : 'text-gray-500'
                }`}>

                  <CheckCircle size={15} />

                  Both passwords must match

                </div>

              </div>

            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                backgroundColor: primaryColor
              }}
              className={buttonClass}
            >

              {loading ? (

                <LoaderCircle
                  size={21}
                  className="animate-spin"
                />

              ) : (

                <KeyRound size={21} />

              )}

              {loading
                ? 'Resetting Password...'
                : 'Reset Password'
              }

            </button>

            <button
              type="button"
              disabled={loading}
              onClick={restartProcess}
              className="w-full text-gray-400 hover:text-white text-sm cursor-pointer"
            >

              Start Again

            </button>

          </form>

        )}


        {/* STEP 4: Password Reset Successful */}

        {step === 4 && (

          <div className="text-center">

            <div className="w-24 h-24 mx-auto bg-green-500/10 border border-green-500/20 rounded-full flex items-center justify-center mb-6">

              <CheckCircle
                size={48}
                className="text-green-400"
              />

            </div>

            <h3 className="text-xl font-bold text-white mb-3">

              Password Reset Successful

            </h3>

            <p className="text-gray-400 text-sm leading-relaxed mb-6">

              Your password has been updated. Please login
              again using your new password.

            </p>

            <div className="bg-[#090b0e] border border-gray-800 rounded-lg p-4 mb-6 flex items-start gap-3 text-left">

              <ShieldCheck
                size={22}
                className="text-green-400 shrink-0"
              />

              <p className="text-gray-400 text-xs leading-relaxed">

                For your security, previous login sessions
                are no longer valid.

              </p>

            </div>

            <button
              type="button"
              onClick={() => setPage('login')}
              style={{
                backgroundColor: primaryColor
              }}
              className={buttonClass}
            >

              Back to Login

              <ArrowRight size={20} />

            </button>

          </div>

        )}


        {/* Security Notice */}

        {step !== 4 && (

          <div className="flex items-center justify-center gap-2 mt-7">

            <ShieldCheck
              size={15}
              className="text-gray-500"
            />

            <p className="text-gray-500 text-xs">

              Secure account recovery

            </p>

          </div>

        )}


        {/* Footer */}

        <div className="border-t border-gray-800 mt-6 pt-5 text-center">

          <p className="text-gray-600 text-xs">

            Powered by FitGym Pro

          </p>

        </div>

      </div>

    </section>

  )

}

export default ForgotPassword