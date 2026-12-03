
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Check, RefreshCw, AlertCircle, LoaderCircle } from 'lucide-react'
import { useGym } from '../context/GymContext'
import api from '../api/axios'

function Plans({ setPage }) {

  const { settings } = useGym()

  const [plans, setPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const requestRef = useRef(null)

  // Fetch Real Membership Plans

  const fetchPlans = useCallback(async (signal) => {

    if (requestRef.current) return

    const request = {}
    requestRef.current = request

    setRefreshing(true)
    setError('')

    try {

      const res = await api.get('/plans', { signal })

      if (signal?.aborted) return

      if (!res.data.success || !Array.isArray(res.data.plans)) {
        throw new Error('Unable to load membership plans.')
      }

      setPlans(
        res.data.plans.filter(
          plan => plan.status === 'Active'
        )
      )

    } catch (error) {

      if (!signal?.aborted) {

        setError(
          error.response?.data?.message ||
          error.message ||
          'Unable to load membership plans.'
        )

      }

    } finally {

      if (requestRef.current === request) {

        requestRef.current = null

        if (!signal?.aborted) {
          setLoading(false)
          setRefreshing(false)
        }

      }

    }

  }, [])

  // Automatic Synchronization

  const controllerRef = useRef(null)

  useEffect(() => {

    const controller = new AbortController()

    controllerRef.current = controller

    function refresh() {

      if (document.visibilityState === 'visible') {
        fetchPlans(controller.signal)
      }

    }

    fetchPlans(controller.signal)

    const interval = setInterval(refresh, 15000)

    window.addEventListener('focus', refresh)
    window.addEventListener('online', refresh)

    document.addEventListener(
      'visibilitychange',
      refresh
    )

    return () => {

      controller.abort()
      requestRef.current = null

      clearInterval(interval)

      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)

      document.removeEventListener(
        'visibilitychange',
        refresh
      )

    }

  }, [fetchPlans])

  const activePlans = [...plans].sort(
    (a, b) => Number(a.price) - Number(b.price)
  )

  return (

    <section className="bg-black py-20 px-6">

      <div className="max-w-7xl mx-auto">

        {/* Section Heading */}

        <div className="text-center mb-14">

          <h2 className="text-4xl md:text-5xl font-black uppercase">

            Membership

            <span style={{ color: settings.primaryColor }}>

              {' '}Plans

            </span>

          </h2>

          <p className="text-gray-400 mt-4">

            Choose the perfect membership for your fitness journey

          </p>

          <button
            type="button"
            disabled={refreshing}
            onClick={() =>
              fetchPlans(controllerRef.current?.signal)
            }
            className="inline-flex items-center gap-2 mt-5 text-sm text-gray-400 hover:text-white cursor-pointer disabled:opacity-50"
          >

            <RefreshCw
              size={16}
              className={refreshing ? 'animate-spin' : ''}
            />

            {refreshing ? 'Updating Plans...' : 'Refresh Plans'}

          </button>

        </div>

        {/* Loading State */}

        {loading && (

          <div className="flex flex-col items-center justify-center py-20">

            <LoaderCircle
              size={40}
              className="animate-spin mb-4"
              style={{ color: settings.primaryColor }}
            />

            <p className="text-gray-400">

              Loading membership plans...

            </p>

          </div>

        )}

        {/* Error Message */}

        {error && (

          <div
            role="alert"
            className="bg-red-500/10 border border-red-500/20 rounded-xl p-5 mb-8 text-center"
          >

            <AlertCircle
              size={28}
              className="text-red-400 mx-auto mb-3"
            />

            <p className="text-red-400">

              {error}

            </p>

            <button
              type="button"
              disabled={refreshing}
              onClick={() =>
                fetchPlans(controllerRef.current?.signal)
              }
              className="mt-4 px-5 py-2 rounded-lg border border-gray-700 hover:bg-white/5 cursor-pointer disabled:opacity-50"
            >

              Try Again

            </button>

          </div>

        )}

        {/* Membership Plan Cards */}

        {!loading && (

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

            {activePlans.map(plan => (

              <div
                key={plan._id || plan.id}
                className="relative bg-[#111111] border rounded-xl p-8 flex flex-col hover:-translate-y-2 transition duration-300"
                style={{
                  borderColor: plan.popular
                    ? settings.primaryColor
                    : '#262626'
                }}
              >

                {/* Popular Badge */}

                {plan.popular && (

                  <div
                    className="absolute -top-4 left-1/2 -translate-x-1/2 px-5 py-2 rounded-full text-xs font-bold whitespace-nowrap"
                    style={{
                      backgroundColor: settings.primaryColor
                    }}
                  >

                    MOST POPULAR

                  </div>

                )}

                {/* Plan Name */}

                <h3 className="text-2xl font-bold text-center">

                  {plan.name}

                </h3>

                {plan.description && (

                  <p className="text-gray-400 text-sm text-center mt-3">

                    {plan.description}

                  </p>

                )}

                {/* Plan Price */}

                <div className="text-center my-6">

                  <span
                    className="text-4xl font-black"
                    style={{ color: settings.primaryColor }}
                  >

                    Rs. {Number(plan.price).toLocaleString('en-PK')}

                  </span>

                  <p className="text-gray-400 mt-2">

                    / {plan.duration} days

                  </p>

                </div>

                {/* Plan Features */}

                <div className="border-t border-gray-800 pt-6 space-y-4 flex-1">

                  {(plan.features || []).map((feature, index) => (

                    <div
                      key={index}
                      className="flex items-center gap-3"
                    >

                      <Check
                        size={20}
                        className="shrink-0"
                        style={{ color: settings.primaryColor }}
                      />

                      <span className="text-gray-300">

                        {feature}

                      </span>

                    </div>

                  ))}

                </div>

                {/* Join Now Button */}

                <button
                  onClick={() => setPage('register')}
                  className="w-full py-3 mt-8 rounded-md font-bold uppercase cursor-pointer hover:opacity-80"
                  style={{
                    backgroundColor: plan.popular
                      ? settings.primaryColor
                      : 'transparent',
                    border: `1px solid ${settings.primaryColor}`
                  }}
                >

                  Join Now

                </button>

              </div>

            ))}

          </div>

        )}

        {/* Empty State */}

        {!loading && !error && activePlans.length === 0 && (

          <div className="text-center py-16 bg-[#111111] border border-gray-800 rounded-xl">

            <h3 className="text-xl font-bold">

              No Membership Plans Available

            </h3>

            <p className="text-gray-400 mt-3">

              Please check back later for new membership packages.

            </p>

          </div>

        )}

      </div>

    </section>

  )

}

export default Plans
