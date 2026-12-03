import React, { useState } from 'react'

import {
  Dumbbell,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  ShieldCheck,
  LogIn,
  ArrowLeft
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useAuth } from '../context/AuthContext'

function Login({ setPage }) {

  const { settings } = useGym()
  const { login } = useAuth()

  const [role, setRole] = useState('member')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)


  // Change Login Role

  function changeRole(newRole) {

    setRole(newRole)
    setEmail('')
    setPassword('')
    setMessage('')
    setShowPassword(false)

  }


  // Handle Login

  async function handleLogin(e) {

    e.preventDefault()

    if (loading) return

    setMessage('')
    setLoading(true)

    try {

      const user = await login(email, password, role)

      setPassword('')
      setPage(user.role)

    } catch (error) {

      setMessage(
        error.response?.data?.message ||
        error.message ||
        'Login failed. Please try again.'
      )

    } finally {

      setLoading(false)

    }

  }


  // Handle Forgot Password

  function handleForgotPassword() {

    if (loading) return

    setPassword('')
    setShowPassword(false)
    setMessage('')

    setPage('forgot-password')

  }


  return (

    <section className="min-h-screen bg-[#090b0e] flex items-center justify-center px-4 py-12 relative overflow-hidden">

      {/* Background Glow */}

      <div
        className="absolute top-0 left-0 w-72 h-72 rounded-full blur-[150px] opacity-10 pointer-events-none"
        style={{
          backgroundColor: settings.primaryColor
        }}
      />

      <div
        className="absolute bottom-0 right-0 w-72 h-72 rounded-full blur-[150px] opacity-10 pointer-events-none"
        style={{
          backgroundColor: settings.primaryColor
        }}
      />


      {/* Login Card */}

      <div className="relative w-full max-w-md bg-[#111418] border border-gray-800 rounded-2xl p-6 md:p-8 shadow-2xl">

        <button
          type="button"
          disabled={loading}
          onClick={() => setPage('home')}
          className="flex items-center gap-2 text-gray-400 hover:text-white text-sm mb-8 cursor-pointer disabled:opacity-50"
        >

          <ArrowLeft size={18} />

          Back to Home

        </button>


        {/* Gym Branding */}

        <div className="text-center mb-8">

          <div
            className="w-20 h-20 mx-auto rounded-2xl flex items-center justify-center mb-5 overflow-hidden"
            style={{
              backgroundColor: settings.primaryColor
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
              color: settings.primaryColor
            }}
          >

            {settings.gymName}

          </h2>

          <h1 className="text-3xl font-bold text-white">

            Welcome Back

          </h1>

          <p className="text-gray-400 mt-2 text-sm">

            Login to your gym account

          </p>

        </div>


        {/* Role Selection */}

        <div className="grid grid-cols-2 gap-3 mb-8">

          <button
            type="button"
            disabled={loading}
            onClick={() => changeRole('member')}
            aria-pressed={role === 'member'}
            style={
              role === 'member'
                ? {
                    backgroundColor: settings.primaryColor
                  }
                : {}
            }
            className={`flex items-center justify-center gap-2 py-3 rounded-lg font-semibold cursor-pointer transition-colors ${
              role === 'member'
                ? 'text-white'
                : 'bg-[#090b0e] border border-gray-800 text-gray-400 hover:text-white'
            }`}
          >

            <User size={20} />

            Member

          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => changeRole('admin')}
            aria-pressed={role === 'admin'}
            style={
              role === 'admin'
                ? {
                    backgroundColor: settings.primaryColor
                  }
                : {}
            }
            className={`flex items-center justify-center gap-2 py-3 rounded-lg font-semibold cursor-pointer transition-colors ${
              role === 'admin'
                ? 'text-white'
                : 'bg-[#090b0e] border border-gray-800 text-gray-400 hover:text-white'
            }`}
          >

            <ShieldCheck size={20} />

            Admin

          </button>

        </div>


        {/* Login Form */}

        <form
          onSubmit={handleLogin}
          className="space-y-5"
        >

          {/* Email Address */}

          <div>

            <label
              htmlFor="email"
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
                id="email"
                type="email"
                value={email}
                disabled={loading}
                onChange={e => {
                  setEmail(e.target.value)
                  setMessage('')
                }}
                placeholder="Enter your email"
                autoComplete="email"
                className="w-full bg-[#090b0e] border border-gray-800 rounded-lg pl-12 pr-4 py-3.5 text-white outline-none focus:border-orange-500 transition-colors"
                required
              />

            </div>

          </div>


          {/* Password */}

          <div>

            <label
              htmlFor="password"
              className="block text-gray-300 text-sm font-medium mb-2"
            >

              Password

            </label>

            <div className="relative">

              <Lock
                size={20}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                disabled={loading}
                onChange={e => {
                  setPassword(e.target.value)
                  setMessage('')
                }}
                placeholder="Enter your password"
                autoComplete="current-password"
                className="w-full bg-[#090b0e] border border-gray-800 rounded-lg pl-12 pr-12 py-3.5 text-white outline-none focus:border-orange-500 transition-colors"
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


            {/* Forgot Password Button */}

            <div className="flex justify-end mt-3">

              <button
                type="button"
                disabled={loading}
                onClick={handleForgotPassword}
                style={{
                  color: settings.primaryColor
                }}
                className="text-sm font-semibold hover:underline cursor-pointer transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >

                Forgot Password?

              </button>

            </div>

          </div>


          {/* Error Message */}

          {message && (

            <div
              role="alert"
              className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg p-3 text-sm"
            >

              {message}

            </div>

          )}


          {/* Login Button */}

          <button
            type="submit"
            disabled={loading}
            style={{
              backgroundColor: settings.primaryColor
            }}
            className="w-full text-white font-bold py-3.5 rounded-lg flex items-center justify-center gap-3 cursor-pointer hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >

            <LogIn size={21} />

            {loading
              ? 'Logging in...'
              : `Login as ${role === 'admin' ? 'Admin' : 'Member'}`
            }

          </button>

        </form>


        {/* Register Link */}

        {role === 'member' && (

          <p className="text-gray-400 text-sm text-center mt-7">

            Don't have an account?

            {' '}

            <button
              type="button"
              disabled={loading}
              onClick={() => setPage('register')}
              style={{
                color: settings.primaryColor
              }}
              className="font-semibold hover:underline cursor-pointer"
            >

              Register Now

            </button>

          </p>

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

export default Login