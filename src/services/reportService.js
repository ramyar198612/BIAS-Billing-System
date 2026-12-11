
import {
  USE_MOCK,
  request,
  downloadFile
} from './api'

function buildQuery(filters = {}) {
  const params = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      params.append(key, value)
    }
  })

  const query = params.toString()
  return query ? `?${query}` : ''
}

export const reportService = {
  async monthly(filters = {}) {
    if (USE_MOCK) {
      return []
    }

    return request(`/reports/monthly/${buildQuery(filters)}`)
  },

  async exportExcel(filters = {}) {
    if (USE_MOCK) {
      throw new Error('Excel export requires the backend.')
    }

    return downloadFile(
      '/reports/monthly/export/',
      'bias-monthly-report.xlsx',
      {
        method: 'POST',
        body: filters
      }
    )
  }
}
