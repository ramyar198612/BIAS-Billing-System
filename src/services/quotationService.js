
import {
  USE_MOCK,
  request,
  mockApi,
  latency,
  downloadFile
} from './api'

const normalizeQuotation = (quotation) => ({
  ...quotation,
  customer:
    quotation.customerName ||
    quotation.customer_name ||
    quotation.customer?.name ||
    quotation.customer ||
    ''
})

const normalizeList = (response) => {
  const rows = Array.isArray(response)
    ? response
    : response?.results || []

  return rows.map(normalizeQuotation)
}

export const quotationService = {
  async list(search = '') {
    if (USE_MOCK) {
      await latency()

      const rows = normalizeList(mockApi.list('quotations'))

      if (!search) return rows

      const query = search.toLowerCase()

      return rows.filter((row) =>
        `${row.quotationNumber || ''} ${row.customer || ''}`
          .toLowerCase()
          .includes(query)
      )
    }

    const response = await request(
      `/quotations/?search=${encodeURIComponent(search)}`
    )

    return normalizeList(response)
  },

  async get(id) {
    if (USE_MOCK) {
      await latency()
      return normalizeQuotation(mockApi.get('quotations', id))
    }

    const response = await request(`/quotations/${id}/`)
    return normalizeQuotation(response)
  },

  async create(payload) {
    if (USE_MOCK) {
      await latency()
      return normalizeQuotation(mockApi.create('quotations', payload))
    }

    const response = await request('/quotations/', {
      method: 'POST',
      body: payload
    })

    return normalizeQuotation(response)
  },

  async update(id, payload) {
    if (USE_MOCK) {
      await latency()
      return normalizeQuotation(mockApi.update('quotations', id, payload))
    }

    const response = await request(`/quotations/${id}/`, {
      method: 'PUT',
      body: payload
    })

    return normalizeQuotation(response)
  },

  async remove(id) {
    if (USE_MOCK) {
      await latency()
      return mockApi.remove('quotations', id)
    }

    return request(`/quotations/${id}/`, {
      method: 'DELETE'
    })
  },

  async downloadPdf(id) {
    if (USE_MOCK) {
      throw new Error('PDF download requires the backend.')
    }

    return downloadFile(
      `/quotations/${id}/pdf/`,
      `quotation-${id}.pdf`
    )
  }
}
