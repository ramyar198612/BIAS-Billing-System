
import { useEffect, useMemo, useState } from 'react'
import { FileSpreadsheet } from 'lucide-react'

import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Button from '../components/ui/Button'
import StatusBadge from '../components/ui/StatusBadge'
import DataTable from '../components/DataTable'

import { reportService } from '../services/reportService'
import { formatCurrency } from '../utils/calc'
import { useToast } from '../utils/Toast'

const initialFilters = {
  month: '',
  from: '',
  to: '',
  status: '',
  gst: ''
}

export default function MonthlyInvoiceReport() {
  const notify = useToast()

  const [filters, setFilters] = useState(initialFilters)
  const [appliedFilters, setAppliedFilters] = useState(initialFilters)

  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)

  const load = async (selectedFilters) => {
    setLoading(true)

    try {
      const response = await reportService.monthly(selectedFilters)

      const data = Array.isArray(response)
        ? response
        : response?.results || []

      setRows(data)
    } catch (error) {
      notify(error.message || 'Unable to load monthly report')
      setRows([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load(initialFilters)
  }, [])

  const set = (key, value) => {
    setFilters((current) => ({
      ...current,
      [key]: value
    }))
  }

  const validateFilters = (selectedFilters) => {
    if (
      selectedFilters.from &&
      selectedFilters.to &&
      selectedFilters.from > selectedFilters.to
    ) {
      notify('From date cannot be later than To date')
      return false
    }

    if (
      selectedFilters.month &&
      (selectedFilters.from || selectedFilters.to)
    ) {
      notify('Use either Month or From/To dates, not both')
      return false
    }

    return true
  }

  const apply = () => {
    if (!validateFilters(filters)) return

    setAppliedFilters({ ...filters })
    load(filters)
  }

  const reset = () => {
    setFilters(initialFilters)
    setAppliedFilters(initialFilters)
    load(initialFilters)
  }

  const exportExcel = async () => {
    // Export exactly the filters used for the displayed report.
    if (!validateFilters(appliedFilters)) return

    setExporting(true)

    try {
      await reportService.exportExcel(appliedFilters)
      notify('Excel report downloaded successfully')
    } catch (error) {
      notify(error.message || 'Excel download failed')
    } finally {
      setExporting(false)
    }
  }

  const totals = useMemo(() => {
    return rows.reduce(
      (sum, row) => ({
        amount: sum.amount + Number(row.amount || 0),
        paid: sum.paid + Number(row.paidAmount || 0),
        pending: sum.pending + Number(row.pendingAmount || 0)
      }),
      {
        amount: 0,
        paid: 0,
        pending: 0
      }
    )
  }, [rows])

  const columns = [
    {
      key: 'invoiceDate',
      header: 'Invoice Date',
      render: (row) => row.invoiceDate || '—'
    },
    {
      key: 'billDate',
      header: 'Bill Date',
      render: (row) => row.billDate || '—'
    },
    {
      key: 'invoiceNumber',
      header: 'Invoice #',
      render: (row) => row.invoiceNumber || '—'
    },
    {
      key: 'billNumber',
      header: 'Bill #',
      render: (row) => row.billNumber || '—'
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => row.customer || '—'
    },
    {
      key: 'businessName',
      header: 'Business Name',
      render: (row) => row.businessName || '—'
    },
    {
      key: 'amount',
      header: 'Total Amount',
      render: (row) => formatCurrency(row.amount)
    },
    {
      key: 'paidAmount',
      header: 'Paid Amount',
      render: (row) => formatCurrency(row.paidAmount)
    },
    {
      key: 'pendingAmount',
      header: 'Pending Amount',
      render: (row) => formatCurrency(row.pendingAmount)
    },
    {
      key: 'paymentStatus',
      header: 'Payment Status',
      render: (row) => <StatusBadge status={row.paymentStatus} />
    },
    {
      key: 'gstInvoice',
      header: 'GST',
      render: (row) => row.gstInvoice ? 'GST' : 'Non-GST'
    }
  ]

  return (
    <div className="space-y-4">

      <Card title="Filters">
        <div className="grid gap-3 md:grid-cols-5">

          <Input
            label="Month"
            type="month"
            value={filters.month}
            onChange={(event) => set('month', event.target.value)}
          />

          <Input
            label="From"
            type="date"
            value={filters.from}
            onChange={(event) => set('from', event.target.value)}
          />

          <Input
            label="To"
            type="date"
            value={filters.to}
            onChange={(event) => set('to', event.target.value)}
          />

          <Select
            label="Payment Status"
            value={filters.status}
            onChange={(event) => set('status', event.target.value)}
          >
            <option value="">All</option>
            <option value="Paid">Paid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Unpaid">Unpaid</option>
          </Select>

          <Select
            label="GST Type"
            value={filters.gst}
            onChange={(event) => set('gst', event.target.value)}
          >
            <option value="">All</option>
            <option value="gst">GST Invoice</option>
            <option value="non-gst">Non-GST Invoice</option>
          </Select>

        </div>

        <div className="mt-3 flex justify-end gap-2">

          <Button
            variant="outline"
            onClick={reset}
            disabled={loading}
          >
            Reset
          </Button>

          <Button
            onClick={apply}
            disabled={loading}
          >
            {loading ? 'Loading…' : 'Apply Filters'}
          </Button>

        </div>
      </Card>

      <Card
        title="Consolidated Monthly Report"
        actions={
          <Button
            variant="navy"
            onClick={exportExcel}
            disabled={exporting || loading}
          >
            <FileSpreadsheet size={16} />
            {exporting ? 'Exporting…' : 'Export to Excel'}
          </Button>
        }
      >

        <DataTable
          columns={columns}
          data={rows}
          emptyMessage={
            loading
              ? 'Loading report...'
              : 'No records for the selected filters.'
          }
        />

        <div className="mt-4 grid gap-3 sm:grid-cols-3">

          <div className="rounded-lg bg-slate-50 p-3 text-right">
            <p className="text-xs text-slate-500">Total Amount</p>
            <p className="font-bold text-navy">
              {formatCurrency(totals.amount)}
            </p>
          </div>

          <div className="rounded-lg bg-green-50 p-3 text-right">
            <p className="text-xs text-green-700">Total Paid</p>
            <p className="font-bold text-green-700">
              {formatCurrency(totals.paid)}
            </p>
          </div>

          <div className="rounded-lg bg-amber-50 p-3 text-right">
            <p className="text-xs text-amber-700">Total Pending</p>
            <p className="font-bold text-amber-700">
              {formatCurrency(totals.pending)}
            </p>
          </div>

        </div>

      </Card>
    </div>
  )
}
