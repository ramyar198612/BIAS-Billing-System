import { USE_MOCK, request, mockApi, latency } from './api'

export const customerService = {
  async list({ search = '' } = {}) {
    if (USE_MOCK) {
      await latency()
      const q = search.trim().toLowerCase()
      if (!q) return [...mockApi.list('customers')]
      return mockApi
        .list('customers')
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.company.toLowerCase().includes(q)
        )
    }
    const qs = search ? `?search=${encodeURIComponent(search)}` : ''
    return request(`/customers/${qs}`)
  },

  async get(id) {
    if (USE_MOCK) {
      await latency()
      return mockApi.get('customers', id)
    }
    return request(`/customers/${id}/`)
  },

  async create(payload) {
    if (USE_MOCK) {
      await latency()
      return mockApi.create('customers', payload)
    }
    return request('/customers/', { method: 'POST', body: payload })
  },

  async update(id, payload) {
    if (USE_MOCK) {
      await latency()
      return mockApi.update('customers', id, payload)
    }
    return request(`/customers/${id}/`, { method: 'PUT', body: payload })
  },

  async remove(id) {
    if (USE_MOCK) {
      await latency()
      return mockApi.remove('customers', id)
    }
    return request(`/customers/${id}/`, { method: 'DELETE' })
  }
}