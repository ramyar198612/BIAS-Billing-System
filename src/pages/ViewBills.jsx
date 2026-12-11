
import { useEffect, useMemo, useState } from 'react'
import { Search, Eye, Trash2, Download } from 'lucide-react'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import StatusBadge from '../components/ui/StatusBadge'
import DataTable from '../components/DataTable'
import { billService } from '../services/billService'
import { formatCurrency } from '../utils/calc'
import { useToast } from '../utils/Toast'

export default function ViewBills() {
  const notify = useToast()

  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)

  const load = () => billService.list().then(setRows)

  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()

    if (!q) return rows

    return rows.filter(
      (r) =>
        (r.billNumber || '').toLowerCase().includes(q) ||
        (r.customer || '').toLowerCase().includes(q)
    )
  }, [rows, search])

  const handleDelete = async () => {
    if (!confirmDelete) return

    try {
      await billService.remove(confirmDelete.id)
      setConfirmDelete(null)
      await load()
      notify('Bill deleted')
    } catch (error) {
      notify(error.message || 'Unable to delete bill')
    }
  }

  const handleDownloadPdf = async (bill) => {
    try {
      setDownloadingId(bill.id)

      await billService.downloadPdf(bill.id)

      notify('Bill PDF downloaded successfully')
    } catch (error) {
      notify(error.message || 'Unable to download Bill PDF')
    } finally {
      setDownloadingId(null)
    }
  }

  const columns = [
    { key: 'billNumber', header: 'Bill #' },
    { key: 'billDate', header: 'Date' },
    { key: 'customer', header: 'Customer' },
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
        <div className="flex items-center gap-3">
          <button
            className="text-slate-500 hover:text-accent"
            title="View"
            onClick={() => setSelected(r)}
          >
            <Eye size={16} />
          </button>

          <button
            className={`text-blue-600 hover:text-blue-800 ${
              downloadingId === r.id
                ? 'opacity-50 cursor-wait'
                : ''
            }`}
            title="Download Bill PDF"
            disabled={downloadingId === r.id}
            onClick={() => handleDownloadPdf(r)}
          >
            <Download size={16} />
          </button>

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
        title="Bills"
        actions={
          <div className="relative w-64">
            <Search
              size={16}
              className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <Input
              placeholder="Search bill or customer"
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
          emptyMessage="No bills match your search."
        />
      </Card>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.billNumber || 'Bill'}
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
              {selected.billDate}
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

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete bill?"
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
          <strong>{confirmDelete?.billNumber}</strong>?
        </p>
      </Modal>
    </div>
  )
}
