
import React, {
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react'

import {
  Award,
  Camera,
  Globe,
  UserRound,
  Clock,
  RefreshCw,
  LoaderCircle,
  AlertCircle
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import api from '../api/axios'

function Trainers() {

  const { settings } = useGym()

  const [trainers, setTrainers] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const requestRef = useRef(null)
  const controllerRef = useRef(null)

  // Fetch Real Trainers

  const fetchTrainers = useCallback(async (signal) => {

    if (requestRef.current || signal?.aborted) return

    const request = {}

    requestRef.current = request

    setRefreshing(true)
    setError('')

    try {

      const res = await api.get('/trainers', {
        signal
      })

      if (signal?.aborted) return

      if (
        !res.data.success ||
        !Array.isArray(res.data.trainers)
      ) {

        throw new Error('Unable to load trainers.')

      }

      const availableTrainers = res.data.trainers.filter(
        trainer => trainer.status === 'Available'
      )

      setTrainers(availableTrainers)

    } catch (error) {

      if (!signal?.aborted) {

        setError(
          error.response?.data?.message ||
          error.message ||
          'Unable to load trainers.'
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

  useEffect(() => {

    const controller = new AbortController()

    controllerRef.current = controller

    function refresh() {

      if (document.visibilityState === 'visible') {

        fetchTrainers(controller.signal)

      }

    }

    fetchTrainers(controller.signal)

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

  }, [fetchTrainers])

  // Manual Refresh

  function handleRefresh() {

    fetchTrainers(controllerRef.current?.signal)

  }

  return (

    <section className="bg-[#090b0e] py-12 px-6 text-white">

      <div className="max-w-7xl mx-auto">

        {/* Section Heading */}

        <div className="text-center mb-10">

          <p
            className="text-sm font-semibold tracking-widest uppercase mb-3"
            style={{ color: settings.primaryColor }}
          >

            Meet Our Professionals

          </p>

          <h2 className="text-4xl md:text-5xl font-bold">

            Our Expert

            <span style={{ color: settings.primaryColor }}>

              {' '}Trainers

            </span>

          </h2>

          <p className="text-gray-400 mt-3">

            Meet our fitness professionals and explore
            their experience and specializations.

          </p>

          {/* Refresh Button */}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 mt-5 text-sm text-gray-400 hover:text-white cursor-pointer disabled:opacity-50"
          >

            <RefreshCw
              size={16}
              className={refreshing ? 'animate-spin' : ''}
            />

            {refreshing
              ? 'Updating Trainers...'
              : 'Refresh Trainers'}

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

              Loading trainers...

            </p>

          </div>

        )}

        {/* Error Message */}

        {error && (

          <div
            role="alert"
            className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 mb-8 text-center"
          >

            <AlertCircle
              size={30}
              className="text-red-400 mx-auto mb-3"
            />

            <p className="text-red-400">

              {error}

            </p>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              className="mt-4 px-5 py-2 border border-gray-700 rounded-lg hover:bg-white/5 cursor-pointer disabled:opacity-50"
            >

              Try Again

            </button>

          </div>

        )}

        {/* Trainer Cards */}

        {!loading && (

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

            {trainers.map(trainer => (

              <div
                key={trainer._id || trainer.id}
                className="group bg-[#111418] border border-gray-800 rounded-xl overflow-hidden hover:border-(--gym-primary) transition duration-300"
              >

                {/* Trainer Image */}

                <div className="relative h-80 overflow-hidden">

                  <div className="absolute inset-0 flex items-center justify-center bg-[#111418]">

                    <UserRound
                      size={70}
                      className="text-gray-600"
                    />

                  </div>

                  {trainer.image && (

                    <img
                      key={trainer.image}
                      src={trainer.image}
                      alt={trainer.name}
                      loading="lazy"
                      className="relative w-full h-full object-cover object-top group-hover:scale-110 transition duration-500"
                      onError={e => {

                        e.currentTarget.style.display = 'none'

                      }}
                    />

                  )}

                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent" />

                  {/* Availability Badge */}

                  <div className="absolute top-4 right-4 bg-green-500/90 text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-2">

                    <span className="w-2 h-2 bg-white rounded-full" />

                    Available

                  </div>

                </div>

                {/* Trainer Information */}

                <div className="p-5 text-center">

                  <h3 className="text-2xl font-bold">

                    {trainer.name}

                  </h3>

                  <p
                    className="font-medium mt-2"
                    style={{ color: settings.primaryColor }}
                  >

                    {trainer.specialization}

                  </p>

                  {/* Experience */}

                  <div className="flex items-center justify-center gap-2 mt-3 text-gray-400">

                    <Award
                      size={18}
                      style={{ color: settings.primaryColor }}
                    />

                    {trainer.experience} Years Experience

                  </div>

                  {/* Working Hours */}

                  <div className="flex items-center justify-center gap-2 mt-3 text-gray-400 text-sm">

                    <Clock
                      size={18}
                      style={{ color: settings.primaryColor }}
                    />

                    {trainer.availability || 'Schedule not set'}

                  </div>

                  <div className="w-full h-px bg-gray-800 my-4" />

                  {/* Social Icons - Decorative */}

                  <div
                    className="flex items-center justify-center gap-4"
                    aria-hidden="true"
                  >

                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">

                      <Camera size={18} />

                    </div>

                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">

                      <Globe size={18} />

                    </div>

                  </div>

                </div>

              </div>

            ))}

          </div>

        )}

        {/* Empty State */}

        {!loading && !error && trainers.length === 0 && (

          <div className="bg-[#111418] border border-gray-800 rounded-xl text-center py-16">

            <UserRound
              size={55}
              className="text-gray-600 mx-auto mb-4"
            />

            <h3 className="text-xl font-bold">

              No Trainers Available

            </h3>

            <p className="text-gray-400 mt-3">

              Please check back later to meet our training team.

            </p>

          </div>

        )}

      </div>

    </section>

  )

}

export default Trainers
