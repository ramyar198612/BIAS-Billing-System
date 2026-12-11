
import { useEffect, useMemo, useState } from 'react'
import { Search, Eye, Pencil, Download, Trash2 } from 'lucide-react'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import StatusBadge from '../components/ui/StatusBadge'
import DataTable from '../components/DataTable'
import { quotationService } from '../services/quotationService'
import { formatCurrency } from '../utils/calc'
import { useToast } from '../utils/Toast'

export default function ViewQuotations() {
  const notify = useToast()

  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selected, setSelected] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)

  const load = async () => {
    try {
      setLoading(true)
      const data = await quotationService.list()
      setRows(Array.isArray(data) ? data : [])
    } catch (error) {
      notify(error.message || 'Unable to load quotations', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()

    return rows.filter((row) => {
      const quotationNumber = String(row.quotationNumber || '')
      const customer = String(row.customer || row.customerName || '')
      const status = row.status || ''

      const matchSearch =
        !query ||
        quotationNumber.toLowerCase().includes(query) ||
        customer.toLowerCase().includes(query)

      const matchStatus = !statusFilter || status === statusFilter

      return matchSearch && matchStatus
    })
  }, [rows, search, statusFilter])

  const handleDelete = async () => {
    if (!confirmDelete) return

    try {
      setDeleting(true)
      await quotationService.remove(confirmDelete.id)

      setConfirmDelete(null)
      notify('Quotation deleted successfully')
      await load()
    } catch (error) {
      notify(error.message || 'Failed to delete quotation', 'error')
    } finally {
      setDeleting(false)
    }
  }

  const handleDownload = async (row) => {
    try {
      await quotationService.downloadPdf(row.id)
      notify('Quotation PDF downloaded successfully')
    } catch (error) {
      notify(error.message || 'PDF download failed', 'error')
    }
  }

  const columns = [
    {
      key: 'quotationNumber',
      header: 'Quotation #',
      render: (row) => row.quotationNumber || '-'
    },
    {
      key: 'quotationDate',
      header: 'Date',
      render: (row) => row.quotationDate || '-'
    },
    {
      key: 'validityDate',
      header: 'Valid Until',
      render: (row) => row.validityDate || '-'
    },
    {
      key: 'customer',
      header: 'Customer',
      render: (row) => row.customer || row.customerName || '-'
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (row) => formatCurrency(row.amount || 0)
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="text-slate-500 hover:text-accent"
            title="View"
            onClick={() => setSelected(row)}
          >
            <Eye size={16} />
          </button>

          <button
            type="button"
            className="text-slate-500 hover:text-accent"
            title="Edit"
            onClick={() =>
              notify('Quotation editing is not implemented yet', 'error')
            }
          >
            <Pencil size={16} />
          </button>

          <button
            type="button"
            className="text-slate-500 hover:text-accent"
            title="Download PDF"
            onClick={() => handleDownload(row)}
          >
            <Download size={16} />
          </button>

          <button
            type="button"
            className="text-red-500 hover:text-red-700"
            title="Delete"
            onClick={() => setConfirmDelete(row)}
          >
            <Trash2 size={16} />
          </button>
        </div>
      )
    }
  ]

  return (
    <div className="space-y-4">
      <Card
        title="Quotations"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              className="rounded-md border border-slate-300 px-2 py-2 text-sm"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="Draft">Draft</option>
              <option value="Sent">Sent</option>
              <option value="Accepted">Accepted</option>
              <option value="Rejected">Rejected</option>
              <option value="Expired">Expired</option>
            </select>

            <div className="relative w-56">
              <Search
                size={16}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                placeholder="Search quotation or customer"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-8"
              />
            </div>
          </div>
        }
      >
        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading quotations...
          </p>
        ) : (
          <DataTable
            columns={columns}
            data={filtered}
            emptyMessage="No quotations match your filters."
          />
        )}
      </Card>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.quotationNumber || 'Quotation'}
        footer={
          <Button onClick={() => setSelected(null)}>
            Close
          </Button>
        }
      >
        {selected && (
          <div className="space-y-2 text-sm">
            <p>
              <span className="text-slate-500">Customer:</span>{' '}
              {selected.customer || selected.customerName || '-'}
            </p>

            <p>
              <span className="text-slate-500">Date:</span>{' '}
              {selected.quotationDate || '-'}
            </p>

            <p>
              <span className="text-slate-500">Valid Until:</span>{' '}
              {selected.validityDate || '-'}
            </p>

            <p>
              <span className="text-slate-500">Subtotal:</span>{' '}
              {formatCurrency(selected.amount || 0)}
            </p>

            <p>
              <span className="text-slate-500">GST:</span>{' '}
              {formatCurrency(selected.gst || 0)}
            </p>

            <p>
              <span className="text-slate-500">Total:</span>{' '}
              {formatCurrency(selected.totalAmount || 0)}
            </p>

            <p className="flex items-center gap-2">
              <span className="text-slate-500">Status:</span>
              <StatusBadge status={selected.status} />
            </p>

            {selected.notes && (
              <p>
                <span className="text-slate-500">Notes:</span>{' '}
                {selected.notes}
              </p>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => !deleting && setConfirmDelete(null)}
        title="Delete quotation?"
        footer={
          <>
            <Button
              variant="outline"
              disabled={deleting}
              onClick={() => setConfirmDelete(null)}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              disabled={deleting}
              onClick={handleDelete}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This action cannot be undone. Delete{' '}
          <strong>{confirmDelete?.quotationNumber}</strong>?
        </p>
      </Modal>
    </div>
  )
}
