
import {
  customers as mockCustomers,
  invoices as mockInvoices,
  bills as mockBills,
  manualBills as mockManualBills,
  quotations as mockQuotations
} from '../data/mockData'

// Phase 2: Connect to the real Django backend.
export const USE_MOCK = false

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '')

const TOKEN_KEY = 'bias_token'
const REFRESH_KEY = 'bias_refresh'
const USER_KEY = 'bias_user'

const latency = (ms = 250) =>
  new Promise((resolve) => setTimeout(resolve, ms))

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY)
}

export function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
  } catch {
    return null
  }
}

export function isAuthenticated() {
  return Boolean(getAccessToken())
}

export function setAuthTokens(data) {
  if (data.access) localStorage.setItem(TOKEN_KEY, data.access)
  if (data.refresh) localStorage.setItem(REFRESH_KEY, data.refresh)
  if (data.user) localStorage.setItem(USER_KEY, JSON.stringify(data.user))
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
  localStorage.removeItem(USER_KEY)
}

function getErrorMessage(data, fallback) {
  if (typeof data?.detail === 'string') return data.detail
  if (typeof data?.message === 'string') return data.message

  if (data?.errors && typeof data.errors === 'object') {
    return Object.entries(data.errors)
      .map(([field, messages]) =>
        `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`
      )
      .join('\n')
  }

  return fallback
}

let refreshPromise = null

async function refreshAccessToken() {
  const refresh = getRefreshToken()
  if (!refresh) return false

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/auth/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh })
        })

        if (!response.ok) {
          clearAuth()
          return false
        }

        const data = await response.json()
        setAuthTokens(data)
        return Boolean(data.access)
      } catch {
        return false
      } finally {
        refreshPromise = null
      }
    })()
  }

  return refreshPromise
}

async function sendRequest(path, options = {}, retry = true) {
  const {
    method = 'GET',
    body,
    headers = {},
    responseType = 'json'
  } = options

  const token = getAccessToken()

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  })

  if (response.status === 401 && retry &&
      !path.startsWith('/auth/login/') &&
      !path.startsWith('/auth/refresh/')) {
    const refreshed = await refreshAccessToken()

    if (refreshed) {
      return sendRequest(path, options, false)
    }

    clearAuth()
  }

  if (!response.ok) {
    let data = null

    try {
      data = await response.json()
    } catch {
      // Response did not contain JSON.
    }

    throw new Error(
      getErrorMessage(data, `Request failed (${response.status})`)
    )
  }

  if (response.status === 204) return null

  if (responseType === 'blob') return response.blob()
  if (responseType === 'text') return response.text()

  const data = await response.json()

  // Django REST Framework pagination:
  // { count, next, previous, results: [...] }
  if (data && Array.isArray(data.results)) {
    return data.results
  }

  return data
}

export async function request(path, options = {}) {
  return sendRequest(path, options)
}

export async function login(username, password) {
  const data = await request('/auth/login/', {
    method: 'POST',
    body: { username, password }
  })

  setAuthTokens(data)
  return data
}
export async function register(userData) {
  return request('/auth/register/', {
    method: 'POST',
    body: userData
  })
}

export async function forgotPassword(email) {
  return request('/auth/forgot-password/', {
    method: 'POST',
    body: { email }
  })
}

export async function resetPassword(uid, token, newPassword) {
  return request('/auth/reset-password/', {
    method: 'POST',
    body: {
      uid,
      token,
      new_password: newPassword
    }
  })
}
export async function logout() {
  const refresh = getRefreshToken()

  try {
    if (refresh) {
      await request('/auth/logout/', {
        method: 'POST',
        body: { refresh }
      })
    }
  } finally {
    clearAuth()
  }
}

export async function downloadFile(path, filename, options = {}) {
  const blob = await request(path, {
    ...options,
    responseType: 'blob'
  })

  const url = window.URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()

  window.URL.revokeObjectURL(url)

  return true
}

export function normalizeList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.results)) return data.results
  return []
}

/* Mock DB store — retained for optional development use. */
const db = {
  customers: [...mockCustomers],
  invoices: [...mockInvoices],
  bills: [...mockBills],
  manualBills: [...mockManualBills],
  quotations: [...mockQuotations]
}

const nextId = (list) =>
  list.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1

export const mockApi = {
  list(collection) {
    return db[collection] || []
  },

  get(collection, id) {
    return db[collection]?.find((item) => item.id === Number(id)) || null
  },

  create(collection, payload) {
    const record = { ...payload, id: nextId(db[collection]) }
    db[collection].unshift(record)
    return record
  },

  update(collection, id, payload) {
    const list = db[collection]
    const index = list.findIndex((item) => item.id === Number(id))

    if (index === -1) return null

    list[index] = { ...list[index], ...payload, id: Number(id) }
    return list[index]
  },

  remove(collection, id) {
    const list = db[collection]
    const index = list.findIndex((item) => item.id === Number(id))

    if (index === -1) return false

    list.splice(index, 1)
    return true
  }
}

export { db as mockDb, latency }
