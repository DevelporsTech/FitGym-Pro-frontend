
import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL?.trim()

if (!baseURL) {
  throw new Error('VITE_API_URL is not configured')
}

const api = axios.create({

  baseURL: baseURL.replace(/\/+$/, ''),

  timeout: 15000

})

let authToken = null

export function setAuthToken(token) {

  authToken = token || null

}

api.interceptors.request.use(

  (config) => {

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

export default api
