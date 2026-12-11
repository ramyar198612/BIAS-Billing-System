
import {
  USE_MOCK,
  request,
  mockApi,
  latency,
  downloadFile
} from './api'

const collection = 'bills'

// Normalize regular bill customer name
const normalizeBill = (bill) => ({
  ...bill,
  customer:
    bill.customerName ||
    bill.customer_name ||
    bill.customer?.name ||
    bill.customer ||
    ''
})

// Normalize manual bill customer name
const normalizeManualBill = (bill) => ({
  ...bill,
  customer:
    bill.customerName ||
    bill.customer_name ||
    bill.customer?.name ||
    bill.customer ||
    ''
})

// Handle normal and paginated API responses
const normalizeList = (response, normalizer) => {
  const rows = Array.isArray(response)
    ? response
    : response.results || []

  return rows.map(normalizer)
}

// ==========================================
// REGULAR BILLS SERVICE
// ==========================================

export const billService = {
  async list({ search = '' } = {}) {
    if (USE_MOCK) {
      await latency()

      const q = search.trim().toLowerCase()
      const all = mockApi.list(collection).map(normalizeBill)

      if (!q) return all

      return all.filter(
        (b) =>
          (b.billNumber || '').toLowerCase().includes(q) ||
          b.customer.toLowerCase().includes(q)
      )
    }

    const qs = search
      ? `?search=${encodeURIComponent(search)}`
      : ''

    const response = await request(`/bills/${qs}`)

    return normalizeList(response, normalizeBill)
  },

  async get(id) {
    if (USE_MOCK) {
      await latency()
      return normalizeBill(mockApi.get(collection, id))
    }

    const response = await request(`/bills/${id}/`)
    return normalizeBill(response)
  },

  async create(payload) {
    if (USE_MOCK) {
      await latency()

      const sub = (payload.items || []).reduce(
        (s, it) =>
          s +
          Number(it.quantity || 0) *
            Number(it.rate || 0),
        0
      )

      const total =
        sub +
        (sub * Number(payload.gstPercent || 0)) / 100

      return normalizeBill(
        mockApi.create(collection, {
          billNumber: payload.billNumber,
          billDate: payload.billDate,
          customerId: Number(payload.customerId) || null,
          customer: payload.customerCompany || 'New Customer',
          amount: Math.round(total * 100) / 100,
          gst: Number(payload.gstPercent || 0),
          status: 'Unpaid'
        })
      )
    }

    const response = await request('/bills/', {
      method: 'POST',
      body: payload
    })

    return normalizeBill(response)
  },

  async update(id, payload) {
    if (USE_MOCK) {
      await latency()

      return normalizeBill(
        mockApi.update(collection, id, payload)
      )
    }

    const response = await request(`/bills/${id}/`, {
      method: 'PUT',
      body: payload
    })

    return normalizeBill(response)
  },

  async remove(id) {
    if (USE_MOCK) {
      await latency()
      return mockApi.remove(collection, id)
    }

    return request(`/bills/${id}/`, {
      method: 'DELETE'
    })
  },

  // Download individual Bill PDF receipt
  async downloadPdf(id) {
    if (USE_MOCK) {
      throw new Error('PDF download is not available in demo mode')
    }

    return downloadFile(
      `/bills/${id}/pdf/`,
      `bill-${id}.pdf`
    )
  }
}

// ==========================================
// MANUAL BILLS SERVICE
// ==========================================

export const manualBillService = {
  async list({ search = '' } = {}) {
    if (USE_MOCK) {
      await latency()

      const q = search.trim().toLowerCase()

      const all = mockApi
        .list('manualBills')
        .map(normalizeManualBill)

      if (!q) return all

      return all.filter(
        (b) =>
          (b.billNumber || '').toLowerCase().includes(q) ||
          b.customer.toLowerCase().includes(q)
      )
    }

    const qs = search
      ? `?search=${encodeURIComponent(search)}`
      : ''

    const response = await request(`/manual-bills/${qs}`)

    return normalizeList(response, normalizeManualBill)
  },

  async get(id) {
    if (USE_MOCK) {
      await latency()

      return normalizeManualBill(
        mockApi.get('manualBills', id)
      )
    }

    const response = await request(`/manual-bills/${id}/`)
    return normalizeManualBill(response)
  },

  async create(payload) {
    if (USE_MOCK) {
      await latency()

      return normalizeManualBill(
        mockApi.create('manualBills', {
          billNumber: payload.billNumber,
          billDate: payload.billDate,
          customerId: Number(payload.customerId) || null,
          customer:
            payload.customerName ||
            payload.customerCompany ||
            payload.customer ||
            'Walk-in Customer',
          amount: Number(payload.amount || 0),
          status: payload.status || 'Unpaid'
        })
      )
    }

    const response = await request('/manual-bills/', {
      method: 'POST',
      body: payload
    })

    return normalizeManualBill(response)
  },

  async update(id, payload) {
    if (USE_MOCK) {
      await latency()

      return normalizeManualBill(
        mockApi.update('manualBills', id, payload)
      )
    }

    const response = await request(`/manual-bills/${id}/`, {
      method: 'PUT',
      body: payload
    })

    return normalizeManualBill(response)
  },

  async remove(id) {
    if (USE_MOCK) {
      await latency()
      return mockApi.remove('manualBills', id)
    }

    return request(`/manual-bills/${id}/`, {
      method: 'DELETE'
    })
  }
}
