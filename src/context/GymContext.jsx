import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react'

import api from '../api/axios'
import { useAuth } from './AuthContext'


// Default Gym Settings

export const defaultSettings = {
  gymName: 'FitGym Pro',
  tagline: 'Build Strength. Stay Fit.',

  logo: '',
  heroImage: '/gym.jpg',
  primaryColor: '#f97316',

  heroHeading: 'BUILD STRENGTH.',
  heroHighlight: 'STAY FIT.',
  heroDescription:
    'Modern equipment. Expert trainers. Flexible plans.',
  heroPrimaryButton: 'Join Now',
  heroSecondaryButton: 'View Plans',

  galleryLabel: 'EXPLORE OUR FACILITIES',
  galleryHeading: 'GYM',
  galleryHighlight: 'GALLERY',
  galleryDescription:
    'Discover our equipment and training environment.',

  email: '',
  phone: '',
  address: 'Sheikhupura, Punjab, Pakistan',

  openingTime: '06:00',
  closingTime: '23:00',
  workingDays: 'Monday - Saturday'
}


// Default Payment Settings

export const defaultPaymentSettings = {
  jazzCashNumber: '',
  easyPaisaNumber: '',
  bankName: '',
  bankAccountNumber: '',
  bankAccountTitle: ''
}


// Payment Character Limits

const paymentLimits = {
  jazzCashNumber: 20,
  easyPaisaNumber: 20,
  bankName: 100,
  bankAccountNumber: 34,
  bankAccountTitle: 100
}


// Hero Character Limits

const heroLimits = {
  heroHeading: 80,
  heroHighlight: 80,
  heroDescription: 300,
  heroPrimaryButton: 30,
  heroSecondaryButton: 30
}


// Gallery Character Limits

const galleryLimits = {
  galleryLabel: 100,
  galleryHeading: 100,
  galleryHighlight: 100,
  galleryDescription: 500
}


// Image Configuration

const allowedImageTypes = [
  'image/jpeg',
  'image/png',
  'image/webp'
]

const maxImageSize = 5 * 1024 * 1024


// Create Context

const GymContext = createContext(null)


// Clean General Settings

function cleanSettings(data = {}) {

  return Object.fromEntries(

    Object.keys(defaultSettings).map(key => [

      key,

      typeof data[key] === 'string'
        ? data[key]
        : defaultSettings[key]

    ])

  )

}


// Clean Payment Settings

function cleanPaymentSettings(data = {}) {

  return Object.fromEntries(

    Object.keys(defaultPaymentSettings).map(key => [

      key,

      typeof data[key] === 'string'
        ? data[key]
        : defaultPaymentSettings[key]

    ])

  )

}


// Validate Payment Settings

function validatePaymentSettings(data) {

  for (const key of Object.keys(paymentLimits)) {

    if (typeof data[key] !== 'string') {

      throw new Error(`${key} must be a string`)

    }

    if (data[key].length > paymentLimits[key]) {

      throw new Error(
        `${key} must not exceed ${paymentLimits[key]} characters`
      )

    }

  }

  const mobileRegex = /^(?:03\d{9}|\+923\d{9})$/

  if (
    data.jazzCashNumber &&
    !mobileRegex.test(data.jazzCashNumber)
  ) {

    throw new Error('Invalid JazzCash number')

  }

  if (
    data.easyPaisaNumber &&
    !mobileRegex.test(data.easyPaisaNumber)
  ) {

    throw new Error('Invalid EasyPaisa number')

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

    throw new Error('Complete all bank account fields')

  }

  if (
    data.bankAccountNumber &&
    !/^[A-Z0-9]{6,34}$/.test(data.bankAccountNumber)
  ) {

    throw new Error('Invalid bank account number')

  }

}


// Validate Hero Settings

function validateHeroSettings(data) {

  for (const key of Object.keys(heroLimits)) {

    if (!Object.hasOwn(data, key)) continue

    if (typeof data[key] !== 'string') {

      throw new Error(`${key} must be a string`)

    }

    if (data[key].length > heroLimits[key]) {

      throw new Error(
        `${key} must not exceed ${heroLimits[key]} characters`
      )

    }

  }

  const requiredHeroFields = {
    heroHeading: 'Hero heading',
    heroPrimaryButton: 'Primary button text',
    heroSecondaryButton: 'Secondary button text'
  }

  for (const [key, label] of Object.entries(requiredHeroFields)) {

    if (
      Object.hasOwn(data, key) &&
      !data[key].trim()
    ) {

      throw new Error(`${label} is required`)

    }

  }

}


// Validate Gallery Settings

function validateGallerySettings(data) {

  for (const key of Object.keys(galleryLimits)) {

    if (!Object.hasOwn(data, key)) continue

    if (typeof data[key] !== 'string') {

      throw new Error(`${key} must be a string`)

    }

    if (data[key].length > galleryLimits[key]) {

      throw new Error(
        `${key} must not exceed ${galleryLimits[key]} characters`
      )

    }

  }

  if (
    Object.hasOwn(data, 'galleryHeading') &&
    !data.galleryHeading.trim()
  ) {

    throw new Error('Gallery heading is required')

  }

}


// Validate Image

function validateImage(file, label) {

  if (!(file instanceof File)) {

    throw new Error(`${label} must be an image file`)

  }

  if (!allowedImageTypes.includes(file.type)) {

    throw new Error(
      `${label} must be JPG, PNG or WEBP`
    )

  }

  if (file.size === 0) {

    throw new Error(`${label} is empty`)

  }

  if (file.size > maxImageSize) {

    throw new Error(`${label} must not exceed 5 MB`)

  }

}


// Gym Provider

export function GymProvider({ children }) {

  const { user } = useAuth()

  const userId = user?.id || user?._id || ''
  const role = user?.role || ''

  const canReadPaymentSettings =
    Boolean(userId) &&
    ['admin', 'member'].includes(role)

  const sessionKey = canReadPaymentSettings
    ? `${userId}:${role}`
    : ''


  // General Settings State

  const [settings, setSettings] =
    useState(defaultSettings)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')


  // Payment Settings State

  const [paymentData, setPaymentData] =
    useState(defaultPaymentSettings)

  const [paymentLoading, setPaymentLoading] =
    useState(false)

  const [paymentSaving, setPaymentSaving] =
    useState(false)

  const [paymentError, setPaymentError] =
    useState('')

  const [paymentLoadedSession, setPaymentLoadedSession] =
    useState('')


  // General Settings References

  const requestId = useRef(0)
  const savingRef = useRef(false)
  const mountedRef = useRef(true)


  // Payment Settings References

  const paymentRequestId = useRef(0)
  const paymentSavingRef = useRef(false)
  const paymentFetchingRef = useRef(false)
  const paymentSessionRef = useRef('')
  const paymentAbortRef = useRef(null)


  // Prevent Previous Session Data From Being Displayed

  const paymentSettings =
    sessionKey &&
    paymentLoadedSession === sessionKey
      ? paymentData
      : defaultPaymentSettings

  const paymentReady =
    Boolean(sessionKey) &&
    paymentLoadedSession === sessionKey &&
    !paymentError


  // Request General Settings

  const requestSettings = useCallback(

    async (method, path, data, timeout = 15000) => {

      const id = ++requestId.current

      setLoading(true)
      setError('')

      try {

        const res = await api({
          method,
          url: path,
          data,
          timeout
        })

        if (!res.data.success || !res.data.settings) {

          throw new Error(
            res.data.message ||
            'Unable to load gym settings'
          )

        }

        const next = cleanSettings(res.data.settings)

        if (
          mountedRef.current &&
          id === requestId.current
        ) {

          setSettings(next)

        }

        return next

      } catch (err) {

        if (
          mountedRef.current &&
          id === requestId.current
        ) {

          setError(
            err.response?.data?.message ||
            err.message ||
            'Unable to process gym settings'
          )

        }

        throw err

      } finally {

        if (
          mountedRef.current &&
          id === requestId.current
        ) {

          setLoading(false)

        }

      }

    },

    []

  )


  // Refresh General Settings

  const refreshSettings = useCallback(() => {

    if (savingRef.current) {

      return Promise.resolve(null)

    }

    return requestSettings('get', '/settings')

  }, [requestSettings])


  // Refresh Payment Account Details

  const refreshPaymentSettings = useCallback(async () => {

    if (
      !sessionKey ||
      paymentSessionRef.current !== sessionKey ||
      paymentSavingRef.current ||
      paymentFetchingRef.current
    ) {

      return null

    }

    const id = ++paymentRequestId.current

    const controller = new AbortController()

    paymentAbortRef.current = controller
    paymentFetchingRef.current = true

    setPaymentLoading(true)

    try {

      const response = await api.get(
        '/settings/payment',
        {
          timeout: 15000,
          signal: controller.signal
        }
      )

      if (
        !response.data.success ||
        !response.data.paymentSettings
      ) {

        throw new Error(
          response.data.message ||
          'Unable to load payment settings'
        )

      }

      const next = cleanPaymentSettings(
        response.data.paymentSettings
      )

      if (
        !controller.signal.aborted &&
        paymentSessionRef.current === sessionKey &&
        id === paymentRequestId.current
      ) {

        setPaymentData(next)
        setPaymentLoadedSession(sessionKey)
        setPaymentError('')

        return next

      }

      return null

    } catch (err) {

      if (
        controller.signal.aborted ||
        paymentSessionRef.current !== sessionKey ||
        id !== paymentRequestId.current
      ) {

        return null

      }

      setPaymentData(defaultPaymentSettings)
      setPaymentLoadedSession('')

      setPaymentError(
        err.response?.data?.message ||
        err.message ||
        'Failed to load payment settings'
      )

      throw err

    } finally {

      if (
        paymentSessionRef.current === sessionKey &&
        id === paymentRequestId.current
      ) {

        paymentFetchingRef.current = false
        paymentAbortRef.current = null
        setPaymentLoading(false)

      }

    }

  }, [sessionKey])


  // Save Payment Account Details - Admin Only

  async function savePaymentSettings(data) {

    if (
      role !== 'admin' ||
      !sessionKey ||
      paymentSessionRef.current !== sessionKey
    ) {

      throw new Error(
        'Only administrators can update payment settings'
      )

    }

    if (paymentSavingRef.current) {

      throw new Error(
        'Payment settings are already being saved'
      )

    }

    const body = {}

    for (const key of Object.keys(defaultPaymentSettings)) {

      if (typeof data?.[key] !== 'string') {

        throw new Error(`${key} must be provided as a string`)

      }

      body[key] = data[key].trim()

    }

    body.jazzCashNumber =
      body.jazzCashNumber.replace(/[\s-]/g, '')

    body.easyPaisaNumber =
      body.easyPaisaNumber.replace(/[\s-]/g, '')

    body.bankAccountNumber =
      body.bankAccountNumber
        .replace(/[\s-]/g, '')
        .toUpperCase()

    validatePaymentSettings(body)


    // Cancel Older Payment Settings Requests

    const id = ++paymentRequestId.current

    paymentAbortRef.current?.abort()

    const controller = new AbortController()

    paymentAbortRef.current = controller

    paymentFetchingRef.current = false
    paymentSavingRef.current = true

    setPaymentLoading(false)
    setPaymentSaving(true)
    setPaymentError('')

    try {

      const response = await api.put(

        '/settings/payment',

        body,

        {
          timeout: 15000,
          signal: controller.signal
        }

      )

      if (
        !response.data.success ||
        !response.data.paymentSettings
      ) {

        throw new Error(
          response.data.message ||
          'Unable to save payment settings'
        )

      }

      const next = cleanPaymentSettings(
        response.data.paymentSettings
      )

      if (
        controller.signal.aborted ||
        paymentSessionRef.current !== sessionKey ||
        id !== paymentRequestId.current
      ) {

        throw new Error('Your session has changed')

      }

      setPaymentData(next)
      setPaymentLoadedSession(sessionKey)
      setPaymentError('')

      return next

    } catch (err) {

      if (
        !controller.signal.aborted &&
        paymentSessionRef.current === sessionKey &&
        id === paymentRequestId.current
      ) {

        setPaymentError(
          err.response?.data?.message ||
          err.message ||
          'Failed to save payment settings'
        )

        setPaymentLoadedSession('')

      }

      throw err

    } finally {

      if (
        paymentSessionRef.current === sessionKey &&
        id === paymentRequestId.current
      ) {

        paymentSavingRef.current = false
        paymentAbortRef.current = null

        setPaymentSaving(false)

      }

    }

  }


  // Save General Settings With Image Upload

  async function saveSettings(data, images = {}) {

    if (savingRef.current) {

      throw new Error('Settings are already being saved')

    }

    savingRef.current = true

    setSaving(true)
    setError('')

    try {

      const body = {}

      const logoFile = images.logoFile
      const heroFile = images.heroFile

      for (const key of Object.keys(defaultSettings)) {

        if (Object.hasOwn(data, key)) {

          if (typeof data[key] !== 'string') {

            throw new Error(`${key} must be a string`)

          }

          body[key] = data[key].trim()

        }

      }

      validateHeroSettings(body)
      validateGallerySettings(body)

      if (logoFile) {

        validateImage(logoFile, 'Gym logo')

      }

      if (heroFile) {

        validateImage(heroFile, 'Hero image')

      }

      if (
        Object.keys(body).length === 0 &&
        !logoFile &&
        !heroFile
      ) {

        throw new Error('No settings changes provided')

      }


      // Create FormData For Image Upload

      if (logoFile || heroFile) {

        const formData = new FormData()

        for (const key of Object.keys(body)) {

          if (key === 'logo' && logoFile) continue

          if (key === 'heroImage' && heroFile) continue

          formData.append(key, body[key])

        }

        if (logoFile) {

          formData.append('logo', logoFile)

        }

        if (heroFile) {

          formData.append('heroImage', heroFile)

        }

        return await requestSettings(
          'put',
          '/settings',
          formData,
          120000
        )

      }

      return await requestSettings(
        'put',
        '/settings',
        body
      )

    } catch (err) {

      if (mountedRef.current) {

        setError(
          err.response?.data?.message ||
          err.message ||
          'Failed to save gym settings'
        )

      }

      throw err

    } finally {

      savingRef.current = false

      if (mountedRef.current) {

        setSaving(false)

      }

    }

  }


  // Save Hero Section Settings

  async function saveHeroSettings(data) {

    const heroData = {}

    for (const key of Object.keys(heroLimits)) {

      if (Object.hasOwn(data, key)) {

        heroData[key] = data[key]

      }

    }

    return await saveSettings(heroData)

  }


  // Reset Hero Section Settings

  async function resetHeroSettings() {

    const heroDefaults = {

      heroHeading: defaultSettings.heroHeading,

      heroHighlight: defaultSettings.heroHighlight,

      heroDescription: defaultSettings.heroDescription,

      heroPrimaryButton: defaultSettings.heroPrimaryButton,

      heroSecondaryButton: defaultSettings.heroSecondaryButton

    }

    return await saveHeroSettings(heroDefaults)

  }


  // Save Gallery Section Settings

  async function saveGallerySettings(data) {

    const galleryData = {}

    for (const key of Object.keys(galleryLimits)) {

      if (Object.hasOwn(data, key)) {

        galleryData[key] = data[key]

      }

    }

    return await saveSettings(galleryData)

  }


  // Reset Gallery Section Settings

  async function resetGallerySettings() {

    const galleryDefaults = {

      galleryLabel: defaultSettings.galleryLabel,

      galleryHeading: defaultSettings.galleryHeading,

      galleryHighlight: defaultSettings.galleryHighlight,

      galleryDescription: defaultSettings.galleryDescription

    }

    return await saveGallerySettings(galleryDefaults)

  }


  // Reset General Gym Settings

  async function resetSettings() {

    if (savingRef.current) {

      throw new Error(
        'Another settings operation is running'
      )

    }

    savingRef.current = true

    setSaving(true)

    try {

      return await requestSettings(
        'post',
        '/settings/reset'
      )

    } finally {

      savingRef.current = false

      if (mountedRef.current) {

        setSaving(false)

      }

    }

  }


  // Load And Synchronize General Settings

  useEffect(() => {

    mountedRef.current = true

    function syncSettings() {

      if (
        document.visibilityState === 'visible' &&
        !savingRef.current
      ) {

        refreshSettings().catch(() => {})

      }

    }

    refreshSettings().catch(() => {})

    const interval = setInterval(
      syncSettings,
      30000
    )

    window.addEventListener(
      'focus',
      syncSettings
    )

    window.addEventListener(
      'online',
      syncSettings
    )

    document.addEventListener(
      'visibilitychange',
      syncSettings
    )

    return () => {

      mountedRef.current = false

      requestId.current += 1

      clearInterval(interval)

      window.removeEventListener(
        'focus',
        syncSettings
      )

      window.removeEventListener(
        'online',
        syncSettings
      )

      document.removeEventListener(
        'visibilitychange',
        syncSettings
      )

    }

  }, [refreshSettings])


  // Load And Synchronize Payment Settings

  useEffect(() => {

    paymentRequestId.current += 1

    paymentAbortRef.current?.abort()
    paymentAbortRef.current = null

    paymentSessionRef.current = sessionKey

    paymentSavingRef.current = false
    paymentFetchingRef.current = false

    setPaymentData(defaultPaymentSettings)
    setPaymentLoadedSession('')
    setPaymentLoading(false)
    setPaymentSaving(false)
    setPaymentError('')


    // Do Not Load Payment Details For Public Visitors

    if (!sessionKey) {

      return

    }


    // Refresh Payment Details

    function syncPaymentSettings() {

      if (
        document.visibilityState === 'visible' &&
        !paymentSavingRef.current
      ) {

        refreshPaymentSettings().catch(() => {})

      }

    }

    refreshPaymentSettings().catch(() => {})


    // Automatically Refresh Every 30 Seconds

    const interval = setInterval(
      syncPaymentSettings,
      30000
    )

    window.addEventListener(
      'focus',
      syncPaymentSettings
    )

    window.addEventListener(
      'online',
      syncPaymentSettings
    )

    document.addEventListener(
      'visibilitychange',
      syncPaymentSettings
    )


    // Cleanup On Logout Or Session Change

    return () => {

      paymentRequestId.current += 1

      paymentSessionRef.current = ''

      paymentAbortRef.current?.abort()
      paymentAbortRef.current = null

      paymentFetchingRef.current = false
      paymentSavingRef.current = false

      clearInterval(interval)

      window.removeEventListener(
        'focus',
        syncPaymentSettings
      )

      window.removeEventListener(
        'online',
        syncPaymentSettings
      )

      document.removeEventListener(
        'visibilitychange',
        syncPaymentSettings
      )

    }

  }, [sessionKey, refreshPaymentSettings])


  // Context Provider

  return (

    <GymContext.Provider

      value={{

        // General Settings

        settings,
        saveSettings,
        resetSettings,
        refreshSettings,

        // Hero Settings

        saveHeroSettings,
        resetHeroSettings,

        // Gallery Settings

        saveGallerySettings,
        resetGallerySettings,

        // General Status

        loading,
        saving,
        error,

        // Payment Settings

        paymentSettings,
        refreshPaymentSettings,
        savePaymentSettings,

        paymentReady,

        paymentLoading:
          Boolean(sessionKey) && paymentLoading,

        paymentSaving:
          Boolean(sessionKey) && paymentSaving,

        paymentError:
          sessionKey ? paymentError : ''

      }}

    >

      <div
        style={{
          '--gym-primary': settings.primaryColor
        }}
      >

        {children}

      </div>

    </GymContext.Provider>

  )

}


// Custom Gym Hook

export function useGym() {

  const context = useContext(GymContext)

  if (!context) {

    throw new Error(
      'useGym must be used inside GymProvider'
    )

  }

  return context

}

export default GymContext