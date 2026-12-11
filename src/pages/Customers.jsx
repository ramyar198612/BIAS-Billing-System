import { useEffect, useMemo, useState } from 'react'
import { Search, Pencil, Trash2, UserPlus } from 'lucide-react'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import DataTable from '../components/DataTable'
import { customerService } from '../services/customerService'
import { useToast } from '../utils/Toast'

const emptyCustomer = {
  name: '',
  company: '',
  email: '',
  mobile: '',
  address: '',
  state: '',
  country: 'India',
  gstin: ''
}

export default function Customers() {
  const notify = useToast()
  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(emptyCustomer)
  const [errors, setErrors] = useState({})
  const [confirmDelete, setConfirmDelete] = useState(null)

  const load = () => customerService.list().then(setRows)
  useEffect(() => {
    load()
  }, [])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) || r.company.toLowerCase().includes(q)
    )
  }, [rows, search])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyCustomer)
    setErrors({})
    setFormOpen(true)
  }

  const openEdit = (row) => {
    setEditingId(row.id)
    setForm({ ...emptyCustomer, ...row })
    setErrors({})
    setFormOpen(true)
  }

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.company.trim()) e.company = 'Company is required'
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Invalid email'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const save = async () => {
    if (!validate()) return
    if (editingId) {
      await customerService.update(editingId, form)
      notify('Customer updated')
    } else {
      await customerService.create(form)
      notify('Customer added')
    }
    setFormOpen(false)
    await load()
  }

  const handleDelete = async () => {
    if (!confirmDelete) return
    await customerService.remove(confirmDelete.id)
    setConfirmDelete(null)
    await load()
    notify('Customer deleted')
  }

  const columns = [
    { key: 'company', header: 'Company' },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'mobile', header: 'Mobile' },
    { key: 'state', header: 'State' },
    { key: 'gstin', header: 'GSTIN' },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="flex items-center gap-2">
          <button
            className="text-slate-500 hover:text-accent"
            title="Edit"
            onClick={() => openEdit(r)}
          >
            <Pencil size={16} />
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
        title="Customers"
        actions={
          <div className="flex items-center gap-2">
            <div className="relative w-56">
              <Search
                size={16}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                placeholder="Search name or company"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8"
              />
            </div>
            <Button onClick={openCreate}>
              <UserPlus size={16} /> Add Customer
            </Button>
          </div>
        }
      >
        <DataTable
          columns={columns}
          data={filtered}
          emptyMessage="No customers match your search."
        />
      </Card>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Customer' : 'Add Customer'}
        footer={
          <>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Cancel
            </Button>
            <Button variant="navy" onClick={save}>
              {editingId ? 'Update' : 'Save'}
            </Button>
          </>
        }
      >
        <div className="grid gap-3 md:grid-cols-2">
          <Input label="Name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} />
          <Input label="Company" value={form.company} onChange={(e) => set('company', e.target.value)} error={errors.company} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} />
          <Input label="Mobile" value={form.mobile} onChange={(e) => set('mobile', e.target.value)} />
          <Input label="Address" value={form.address} onChange={(e) => set('address', e.target.value)} className="md:col-span-2" />
          <Input label="State" value={form.state} onChange={(e) => set('state', e.target.value)} />
          <Input label="Country" value={form.country} onChange={(e) => set('country', e.target.value)} />
          <Input label="GSTIN" value={form.gstin} onChange={(e) => set('gstin', e.target.value)} className="md:col-span-2" />
        </div>
      </Modal>

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete customer?"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          This action cannot be undone. Delete{' '}
          <strong>{confirmDelete?.company}</strong>?
        </p>
      </Modal>
    </div>
  )
}