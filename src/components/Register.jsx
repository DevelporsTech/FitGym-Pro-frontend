
import React, { useState, useEffect } from 'react'

import {
  Dumbbell,
  UserRound,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ClipboardList,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  RefreshCw
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import api from '../api/axios'

function Register({ setPage }) {

  const { settings } = useGym()

  const primaryColor = settings.primaryColor

  const [plans, setPlans] = useState([])
  const [plansLoading, setPlansLoading] = useState(true)
  const [plansError, setPlansError] = useState('')
  const [loading, setLoading] = useState(false)

  const [step, setStep] = useState(1)

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [otp, setOtp] = useState('')
  const [timer, setTimer] = useState(0)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    plan: '',
    password: '',
    confirmPassword: ''
  })

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-800 rounded-lg pl-11 pr-4 py-3 text-white outline-none focus:border-(--gym-primary)'

  // Fetch Real Membership Plans

  useEffect(() => {

    let active = true

    async function fetchPlans() {

      try {

        const res = await api.get('/plans')

        if (active) {
          setPlans(res.data.plans || [])
        }

      } catch (error) {

        if (active) {
          setPlansError(
            'Could not load membership plans. Refresh and try again.'
          )
        }

      } finally {

        if (active) {
          setPlansLoading(false)
        }

      }

    }

    fetchPlans()

    return () => {
      active = false
    }

  }, [])

  const activePlans = plans.filter(
    plan => plan.status === 'Active'
  )

  // OTP Countdown

  useEffect(() => {

    if (timer <= 0) return

    const interval = setTimeout(() => {

      setTimer(previous => previous - 1)

    }, 1000)

    return () => clearTimeout(interval)

  }, [timer])

  // Handle Form Changes

  function handleChange(e) {

    const { name, value } = e.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))

    setError('')

  }

  // Register Account

  async function handleRegister(e) {

    e.preventDefault()

    if (loading) return

    setError('')
    setMessage('')

    if (formData.name.trim().length < 3) {

      setError('Please enter your full name.')
      return

    }

    if (!/^\+?\d{7,15}$/.test(
      formData.phone.replace(/[\s-]/g, '')
    )) {

      setError('Please enter a valid phone number.')
      return

    }

    if (!activePlans.some(
      plan => plan._id === formData.plan
    )) {

      setError('Please select an available membership plan.')
      return

    }

    if (formData.password.length < 8) {

      setError('Password must contain at least 8 characters.')
      return

    }

    if (formData.password !== formData.confirmPassword) {

      setError('Passwords do not match.')
      return

    }

    setLoading(true)

    const email = formData.email.trim().toLowerCase()

    try {

      // Create Real Account

      await api.post('/auth/register', {

        name: formData.name.trim(),

        email,

        phone: formData.phone.replace(/[\s-]/g, ''),

        plan: formData.plan,

        password: formData.password

      })

      // Clear Passwords

      setFormData(previous => ({
        ...previous,
        email,
        password: '',
        confirmPassword: ''
      }))

      setOtp('')
      setStep(2)

      // Send Real Email OTP

      try {

        await api.post('/auth/send-otp', {
          email
        })

        setTimer(60)

        setMessage(
          'Check your email for the verification code.'
        )

      } catch (error) {

        setError(
          error.response?.data?.message ||
          'Account created. Please use Resend OTP to request a code.'
        )

      }

    } catch (error) {

      setError(
        error.response?.data?.message ||
        'Registration failed. Please try again.'
      )

    } finally {

      setLoading(false)

    }

  }

  // Verify Real OTP

  async function handleVerify(e) {

    e.preventDefault()

    if (loading) return

    setError('')

    if (!/^\d{6}$/.test(otp)) {

      setError('Please enter the six-digit OTP.')
      return

    }

    setLoading(true)

    try {

      await api.post('/auth/verify-otp', {

        email: formData.email,

        otp

      })

      setOtp('')
      setTimer(0)
      setMessage('')
      setStep(3)

    } catch (error) {

      setError(
        error.response?.data?.message ||
        'Verification failed. Please try again.'
      )

    } finally {

      setLoading(false)

    }

  }

  // Resend Real OTP

  async function handleResend() {

    if (timer > 0 || loading) return

    setLoading(true)
    setError('')
    setMessage('')

    try {

      await api.post('/auth/resend-otp', {

        email: formData.email

      })

      setOtp('')
      setTimer(60)

      setMessage(
        'Check your email for a new verification code.'
      )

    } catch (error) {

      setError(
        error.response?.data?.message ||
        'Could not request a new code.'
      )

    } finally {

      setLoading(false)

    }

  }

  // Navigate to Login

  function goToLogin() {

    setPage('login')
    window.scrollTo(0, 0)

  }

  return (

    <section className="min-h-[calc(100dvh-80px)] bg-[#090b0e] flex items-center justify-center px-4 py-10 text-white">

      <div className="w-full max-w-lg">

        {/* Registration Card */}

        <div className="bg-[#111418] border border-gray-800 rounded-2xl p-6 md:p-8 shadow-2xl">

          {/* Gym Branding */}

          <div className="text-center mb-8">

            <div
              className="w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4"
              style={{
                backgroundColor: `${primaryColor}20`
              }}
            >

              {settings.logo ? (

                <img
                  src={settings.logo}
                  alt="Gym Logo"
                  className="w-12 h-12 object-contain"
                />

              ) : (

                <Dumbbell
                  size={36}
                  style={{ color: primaryColor }}
                />

              )}

            </div>

            <h2 className="text-2xl font-bold">

              {settings.gymName}

            </h2>

            <p className="text-gray-400 text-sm mt-2">

              Start your fitness journey today

            </p>

          </div>

          {/* Registration Progress */}

          <div className="flex items-center justify-between mb-8">

            {[
              { number: 1, label: 'Register' },
              { number: 2, label: 'Verify Email' },
              { number: 3, label: 'Complete' }
            ].map((item, index) => (

              <React.Fragment key={item.number}>

                {index > 0 && (

                  <div
                    className="flex-1 h-0.5 mx-2"
                    style={{
                      backgroundColor:
                        step >= item.number
                          ? primaryColor
                          : '#374151'
                    }}
                  />

                )}

                <div className="flex flex-col items-center gap-2">

                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center font-semibold"
                    style={{
                      backgroundColor:
                        step >= item.number
                          ? primaryColor
                          : '#1f2937'
                    }}
                  >

                    {step > item.number ? (

                      <CheckCircle size={20} />

                    ) : (

                      item.number

                    )}

                  </div>

                  <span className="text-xs text-gray-400">

                    {item.label}

                  </span>

                </div>

              </React.Fragment>

            ))}

          </div>

          {/* STEP 1 - Registration */}

          {step === 1 && (

            <>

              <h1 className="text-2xl font-bold mb-2">

                Create Account

              </h1>

              <p className="text-gray-400 text-sm mb-6">

                Enter your information to join our gym.

              </p>

              <form
                onSubmit={handleRegister}
                className="space-y-4"
              >

                {/* Full Name */}

                <div className="relative">

                  <UserRound
                    size={19}
                    className="absolute left-4 top-3.5 text-gray-500"
                  />

                  <input
                    type="text"
                    name="name"
                    aria-label="Full Name"
                    placeholder="Full Name"
                    value={formData.name}
                    onChange={handleChange}
                    disabled={loading}
                    className={inputStyle}
                    required
                  />

                </div>

                {/* Email Address */}

                <div className="relative">

                  <Mail
                    size={19}
                    className="absolute left-4 top-3.5 text-gray-500"
                  />

                  <input
                    type="email"
                    name="email"
                    aria-label="Email Address"
                    placeholder="Email Address"
                    value={formData.email}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="email"
                    className={inputStyle}
                    required
                  />

                </div>

                {/* Phone Number */}

                <div className="relative">

                  <Phone
                    size={19}
                    className="absolute left-4 top-3.5 text-gray-500"
                  />

                  <input
                    type="tel"
                    name="phone"
                    aria-label="Phone Number"
                    placeholder="Phone Number"
                    value={formData.phone}
                    onChange={handleChange}
                    disabled={loading}
                    className={inputStyle}
                    required
                  />

                </div>

                {/* Real Membership Plans */}

                <div className="relative">

                  <ClipboardList
                    size={19}
                    className="absolute left-4 top-3.5 text-gray-500"
                  />

                  <select
                    name="plan"
                    aria-label="Membership Plan"
                    value={formData.plan}
                    onChange={handleChange}
                    disabled={loading || plansLoading}
                    className={inputStyle}
                    required
                  >

                    <option value="">

                      {plansLoading
                        ? 'Loading Membership Plans...'
                        : 'Select Membership Plan'
                      }

                    </option>

                    {activePlans.map(plan => (

                      <option
                        key={plan._id}
                        value={plan._id}
                      >

                        {plan.name} - Rs. {
                          Number(plan.price).toLocaleString('en-PK')
                        } / {plan.duration} days

                      </option>

                    ))}

                  </select>

                </div>

                {plansError && (

                  <p className="text-red-400 text-sm">

                    {plansError}

                  </p>

                )}

                {!plansLoading &&
                  !plansError &&
                  activePlans.length === 0 && (

                    <p className="text-yellow-400 text-sm">

                      No membership plans are currently available.

                    </p>

                )}

                {/* Password */}

                <div className="relative">

                  <Lock
                    size={19}
                    className="absolute left-4 top-3.5 text-gray-500"
                  />

                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    aria-label="Password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="new-password"
                    className={`${inputStyle} pr-12`}
                    required
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                    className="absolute right-4 top-3.5 text-gray-400 cursor-pointer"
                  >

                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />
                    }

                  </button>

                </div>

                {/* Confirm Password */}

                <div className="relative">

                  <Lock
                    size={19}
                    className="absolute left-4 top-3.5 text-gray-500"
                  />

                  <input
                    type={
                      showConfirmPassword
                        ? 'text'
                        : 'password'
                    }
                    name="confirmPassword"
                    aria-label="Confirm Password"
                    placeholder="Confirm Password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    disabled={loading}
                    autoComplete="new-password"
                    className={`${inputStyle} pr-12`}
                    required
                  />

                  <button
                    type="button"
                    aria-label={
                      showConfirmPassword
                        ? 'Hide confirm password'
                        : 'Show confirm password'
                    }
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-3.5 text-gray-400 cursor-pointer"
                  >

                    {showConfirmPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />
                    }

                  </button>

                </div>

                {/* Error Message */}

                {error && (

                  <p
                    role="alert"
                    className="text-red-400 text-sm"
                  >

                    {error}

                  </p>

                )}

                {/* Registration Button */}

                <button
                  type="submit"
                  disabled={
                    loading ||
                    plansLoading ||
                    activePlans.length === 0
                  }
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold cursor-pointer hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: primaryColor
                  }}
                >

                  {loading
                    ? 'Please wait...'
                    : 'Continue to Verification'
                  }

                  {loading ? (

                    <RefreshCw
                      size={19}
                      className="animate-spin"
                    />

                  ) : (

                    <ArrowRight size={19} />

                  )}

                </button>

              </form>

              <p className="text-center text-gray-400 text-sm mt-6">

                Already have an account?{' '}

                <button
                  disabled={loading}
                  onClick={goToLogin}
                  className="font-semibold cursor-pointer"
                  style={{ color: primaryColor }}
                >

                  Login

                </button>

              </p>

            </>

          )}

          {/* STEP 2 - Email Verification */}

          {step === 2 && (

            <div className="text-center">

              <div
                className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-5"
                style={{
                  backgroundColor: `${primaryColor}20`
                }}
              >

                <Mail
                  size={38}
                  style={{ color: primaryColor }}
                />

              </div>

              <h1 className="text-2xl font-bold">

                Verify Your Email

              </h1>

              <p className="text-gray-400 text-sm mt-3">

                Enter the six-digit verification code for

              </p>

              <p className="font-semibold mt-2 break-all">

                {formData.email}

              </p>

              {/* OTP Information */}

              <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3 mt-5 text-orange-400 text-sm">

                Check your email inbox or spam folder for your verification code.

              </div>

              <form
                onSubmit={handleVerify}
                className="mt-6 space-y-5"
              >

                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Six-digit verification code"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  disabled={loading}
                  onChange={e => {

                    setOtp(
                      e.target.value.replace(/\D/g, '')
                    )

                    setError('')

                  }}
                  placeholder="000000"
                  className="w-full bg-[#090b0e] border border-gray-800 rounded-xl py-4 text-center text-3xl tracking-[0.4em] font-bold outline-none focus:border-(--gym-primary)"
                  required
                />

                {error && (

                  <p
                    role="alert"
                    className="text-red-400 text-sm"
                  >

                    {error}

                  </p>

                )}

                {message && (

                  <p
                    role="status"
                    className="text-green-400 text-sm"
                  >

                    {message}

                  </p>

                )}

                {/* Verify Button */}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold cursor-pointer hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    backgroundColor: primaryColor
                  }}
                >

                  {loading ? (

                    <RefreshCw
                      size={20}
                      className="animate-spin"
                    />

                  ) : (

                    <ShieldCheck size={20} />

                  )}

                  {loading
                    ? 'Please wait...'
                    : 'Verify Email'
                  }

                </button>

              </form>

              {/* Resend OTP */}

              <div className="mt-6">

                <p className="text-gray-400 text-sm">

                  Didn't receive the code?

                </p>

                <button
                  type="button"
                  disabled={timer > 0 || loading}
                  onClick={handleResend}
                  className="inline-flex items-center gap-2 mt-3 font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  style={{ color: primaryColor }}
                >

                  <RefreshCw size={17} />

                  {timer > 0
                    ? `Resend OTP in ${timer}s`
                    : 'Resend OTP'
                  }

                </button>

              </div>

              <button
                disabled={loading}
                onClick={goToLogin}
                className="flex items-center justify-center gap-2 mx-auto mt-6 text-gray-400 hover:text-white cursor-pointer"
              >

                <ArrowLeft size={17} />

                Back to Login

              </button>

            </div>

          )}

          {/* STEP 3 - Registration Complete */}

          {step === 3 && (

            <div className="text-center py-5">

              <div className="w-24 h-24 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">

                <CheckCircle
                  size={55}
                  className="text-green-400"
                />

              </div>

              <h1 className="text-3xl font-bold">

                Verification Successful!

              </h1>

              <p className="text-gray-400 mt-4 leading-relaxed">

                Welcome, {formData.name}!

                Your email has been verified successfully.

              </p>

              {/* Account Information */}

              <div className="bg-[#090b0e] border border-gray-800 rounded-xl p-4 mt-6 text-left space-y-3">

                <p className="text-gray-400 text-sm">

                  Full Name

                </p>

                <p className="font-semibold">

                  {formData.name}

                </p>

                <p className="text-gray-400 text-sm">

                  Email Address

                </p>

                <p className="font-semibold break-all">

                  {formData.email}

                </p>

                <p className="text-gray-400 text-sm">

                  Membership Plan

                </p>

                <p
                  className="font-semibold"
                  style={{ color: primaryColor }}
                >

                  {plans.find(
                    plan => plan._id === formData.plan
                  )?.name || 'Unavailable'}

                </p>

              </div>

              {/* Membership Status */}

              <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-3 mt-5">

                <p className="text-yellow-400 text-sm">

                  Your membership remains pending until payment approval.

                </p>

              </div>

              {/* Login Button */}

              <button
                onClick={goToLogin}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold cursor-pointer mt-6 hover:opacity-90"
                style={{
                  backgroundColor: primaryColor
                }}
              >

                Go to Login

                <ArrowRight size={19} />

              </button>

            </div>

          )}

        </div>

        {/* Back to Home */}

        <button
          disabled={loading}
          onClick={() => {

            setPage('home')
            window.scrollTo(0, 0)

          }}
          className="flex items-center justify-center gap-2 mx-auto mt-6 text-gray-400 hover:text-white cursor-pointer"
        >

          <ArrowLeft size={18} />

          Back to Home

        </button>

      </div>

    </section>

  )

}

export default Register
