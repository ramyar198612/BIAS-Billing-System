
import {
  USE_MOCK,
  request,
  mockApi,
  latency,
  downloadFile
} from './api'

export const invoiceService = {
  async list(search = '') {
    if (USE_MOCK) {
      await latency()
      const rows = mockApi.list('invoices').map((r) => ({
        ...r,
        customer: r.customer || r.customerName || ''
      }))

      if (!search) return rows

      const q = search.toLowerCase()
      return rows.filter((r) =>
        `${r.invoiceNumber || ''} ${r.customer || ''}`
          .toLowerCase()
          .includes(q)
      )
    }

    const response = await request(
      `/invoices/?search=${encodeURIComponent(search)}`
    )

    const rows = Array.isArray(response)
      ? response
      : response.results || []

    return rows.map((r) => ({
      ...r,
      customer: r.customerName || r.customer || ''
    }))
  },

  async get(id) {
    if (USE_MOCK) {
      await latency()
      return mockApi.get('invoices', id)
    }

    const r = await request(`/invoices/${id}/`)
    return {
      ...r,
      customer: r.customerName || r.customer || ''
    }
  },

  async create(payload) {
    if (USE_MOCK) {
      await latency()
      return mockApi.create('invoices', payload)
    }

    return request('/invoices/', {
      method: 'POST',
      body: payload
    })
  },

  async update(id, payload) {
    if (USE_MOCK) {
      await latency()
      return mockApi.update('invoices', id, payload)
    }

    return request(`/invoices/${id}/`, {
      method: 'PUT',
      body: payload
    })
  },

  async remove(id) {
    if (USE_MOCK) {
      await latency()
      return mockApi.remove('invoices', id)
    }

    return request(`/invoices/${id}/`, {
      method: 'DELETE'
    })
  },

  async downloadPdf(id) {
    if (USE_MOCK) {
      throw new Error('PDF download requires the backend.')
    }

    return downloadFile(
      `/invoices/${id}/pdf/`,
      `invoice-${id}.pdf`
    )
  }
}
