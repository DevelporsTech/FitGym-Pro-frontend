
import axios from 'axios'

// API Configuration

const baseURL = import.meta.env.VITE_API_URL?.trim()

if (!baseURL) {

  throw new Error('VITE_API_URL is not configured')

}

const api = axios.create({

  baseURL: baseURL.replace(/\/+$/, ''),

  timeout: 20000

})

// Retry Configuration

const MAX_RETRIES = 2

const RETRY_DELAY = 1000

const RETRY_STATUS_CODES = [
  408,
  502,
  503,
  504
]

// Authentication

let authToken = null

let authVersion = 0

export function setAuthToken(token) {

  const nextToken = token || null

  if (authToken !== nextToken) {

    authToken = nextToken

    authVersion += 1

  }

}

// Retry Delay

function wait(ms) {

  return new Promise(resolve => {

    setTimeout(resolve, ms)

  })

}

// Request Interceptor

api.interceptors.request.use(

  (config) => {

    if (config._authVersion === undefined) {

      config._authVersion = authVersion

    }

    if (config._authVersion !== authVersion) {

      throw new axios.CanceledError(
        'Authentication session changed'
      )

    }

    if (authToken) {

      config.headers.set(
        'Authorization',
        `Bearer ${authToken}`
      )

    } else {

      config.headers.delete('Authorization')

    }

    if (config.data instanceof FormData) {

      config.headers.delete('Content-Type')

    } else if (config.data != null) {

      config.headers.set(
        'Content-Type',
        'application/json'
      )

    }

    return config

  },

  (error) => {

    return Promise.reject(error)

  }

)

// Response Interceptor

api.interceptors.response.use(

  (response) => {

    if (
      response.config._authVersion !== authVersion
    ) {

      return Promise.reject(
        new axios.CanceledError(
          'Authentication session changed'
        )
      )

    }

    return response

  },

  async (error) => {

    const config = error.config

    // Do Not Retry Cancelled Requests

    if (
      axios.isCancel(error) ||
      !config ||
      config.signal?.aborted
    ) {

      return Promise.reject(error)

    }

    // Prevent Requests From Old Sessions

    if (config._authVersion !== authVersion) {

      return Promise.reject(
        new axios.CanceledError(
          'Authentication session changed'
        )
      )

    }

    const method = (
      config.method || 'get'
    ).toLowerCase()

    // Retry Read-Only Requests Only

    if (!['get', 'head'].includes(method)) {

      return Promise.reject(error)

    }

    const status = error.response?.status

    const isNetworkError =
      error.code === 'ERR_NETWORK'

    const isTimeout =
      error.code === 'ECONNABORTED' ||
      error.code === 'ETIMEDOUT'

    const isTemporaryError =
      RETRY_STATUS_CODES.includes(status)

    // Retry Temporary Failures Only

    if (
      !isNetworkError &&
      !isTimeout &&
      !isTemporaryError
    ) {

      return Promise.reject(error)

    }

    config._retryCount =
      config._retryCount || 0

    // Stop After Maximum Retries

    if (config._retryCount >= MAX_RETRIES) {

      return Promise.reject(error)

    }

    config._retryCount += 1

    const delay =
      RETRY_DELAY *
      Math.pow(2, config._retryCount - 1)

    // Development Logging Only

    if (import.meta.env.DEV) {

      console.warn(
        `Retrying API request (${config._retryCount}/${MAX_RETRIES})`
      )

    }

    await wait(delay)

    // Check Session and Cancellation Again

    if (
      config.signal?.aborted ||
      config._authVersion !== authVersion
    ) {

      return Promise.reject(
        new axios.CanceledError(
          'Request cancelled'
        )
      )

    }

    return api(config)

  }

)

export default api
