
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Eye,
  Pencil,
  Download,
  Trash2,
  Receipt
} from 'lucide-react'

import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import StatusBadge from '../components/ui/StatusBadge'
import DataTable from '../components/DataTable'

import { invoiceService } from '../services/invoiceService'
import { formatCurrency } from '../utils/calc'
import { useToast } from '../utils/Toast'

export default function ViewInvoices() {
  const navigate = useNavigate()
  const notify = useToast()

  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = () => invoiceService.list().then(setRows)

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    if (!q) return rows

    return rows.filter(
      (r) =>
        (r.invoiceNumber || '').toLowerCase().includes(q) ||
        (r.customer || '').toLowerCase().includes(q)
    )
  }, [rows, search])

  const handleDelete = async () => {
    if (!confirmDelete) return

    try {
      await invoiceService.remove(confirmDelete.id)
      setConfirmDelete(null)
      await load()
      notify('Invoice deleted')
    } catch (error) {
      notify(error.message || 'Invoice deletion failed', 'error')
    }
  }

  const columns = [
    {
      key: 'invoiceNumber',
      header: 'Invoice #'
    },
    {
      key: 'invoiceDate',
      header: 'Date'
    },
    {
      key: 'customer',
      header: 'Customer'
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (r) => formatCurrency(r.amount)
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status} />
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">

          {/* View Invoice */}
          <button
            className="text-slate-500 hover:text-accent"
            title="View"
            onClick={() => setSelected(r)}
          >
            <Eye size={16} />
          </button>

          {/* Edit Invoice */}
          <button
            className="text-slate-500 hover:text-accent"
            title="Edit"
            onClick={() =>
              notify('Edit UI is stubbed in Phase 1', 'error')
            }
          >
            <Pencil size={16} />
          </button>

          {/* Create Bill / Record Payment */}
          <button
            className="text-blue-600 hover:text-blue-800"
            title="Create Bill / Record Payment"
            onClick={() => navigate(`/invoices/${r.id}/payment`)}
          >
            <Receipt size={16} />
          </button>

          {/* Download Invoice PDF */}
          <button
            className="text-slate-500 hover:text-accent"
            title="Download PDF"
            onClick={async () => {
              try {
                await invoiceService.downloadPdf(r.id)
                notify('Invoice PDF downloaded successfully')
              } catch (error) {
                notify(error.message || 'PDF download failed', 'error')
              }
            }}
          >
            <Download size={16} />
          </button>

          {/* Delete Invoice */}
          <button
            className="text-red-500 hover:text-red-700"
            title="Delete"
            onClick={() => setConfirmDelete(r)}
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
        title="Invoices"
        actions={
          <div className="relative w-64">
            <Search
              size={16}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <Input
              placeholder="Search invoice or customer"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8"
            />
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage="No invoices match your search."
        />
      </Card>

      {/* View Invoice Modal */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.invoiceNumber || 'Invoice'}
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
              {selected.customer}
            </p>

            <p>
              <span className="text-slate-500">Date:</span>{' '}
              {selected.invoiceDate}
            </p>

            <p>
              <span className="text-slate-500">Amount:</span>{' '}
              {formatCurrency(selected.amount)}
            </p>

            <p className="flex items-center gap-2">
              <span className="text-slate-500">Status:</span>
              <StatusBadge status={selected.status} />
            </p>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete invoice?"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setConfirmDelete(null)}
            >
              Cancel
            </Button>

            <Button
              variant="danger"
              onClick={handleDelete}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This action cannot be undone. Delete{' '}
          <strong>{confirmDelete?.invoiceNumber}</strong>?
        </p>
      </Modal>

    </div>
  )
}
