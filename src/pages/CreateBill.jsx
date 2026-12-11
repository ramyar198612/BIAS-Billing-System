import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Button from '../components/ui/Button'
import LineItemsTable from '../components/LineItemsTable'
import { customerService } from '../services/customerService'
import { billService } from '../services/billService'
import {
  calcSubtotal,
  calcGst,
  calcGrandTotal,
  formatCurrency,
  todayISO
} from '../utils/calc'
import { useToast } from '../utils/Toast'

const initialForm = {
  billNumber: `BILL-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`,
  billDate: todayISO(),
  customerId: '',
  notes: '',
  gstPercent: 18,
  items: [{ id: 1, description: '', quantity: 1, rate: 0 }]
}

export default function CreateBill() {
  const notify = useToast()
  const navigate = useNavigate()
  const [customers, setCustomers] = useState([])
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    customerService.list().then(setCustomers)
  }, [])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const validate = () => {
    const e = {}
    if (!form.customerId) e.customerId = 'Customer is required'
    if (!form.billDate) e.billDate = 'Bill date is required'
    if (!form.items.some((i) => i.description.trim()))
      e.items = 'Add at least one line item'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (ev) => {
    ev.preventDefault()
    if (!validate()) {
      notify('Please fix the highlighted fields', 'error')
      return
    }
    const selected = customers.find((c) => c.id === Number(form.customerId))
    setSubmitting(true)
    try {
      await billService.create({
        ...form,
        customerCompany: selected?.company || '',
        items: form.items.map((i) => ({
          ...i,
          quantity: Number(i.quantity),
          rate: Number(i.rate)
        }))
      })
      notify('Bill created successfully')
      setTimeout(() => navigate('/bills'), 600)
    } catch (err) {
      notify(err.message || 'Failed to create bill', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const sub = calcSubtotal(form.items)
  const gst = calcGst(sub, form.gstPercent)

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card title="Bill Details">
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            label="Bill Number"
            value={form.billNumber}
            onChange={(e) => set('billNumber', e.target.value)}
          />
          <Input
            label="Bill Date"
            type="date"
            value={form.billDate}
            onChange={(e) => set('billDate', e.target.value)}
            error={errors.billDate}
          />
          <Select
            label="Customer"
            value={form.customerId}
            onChange={(e) => set('customerId', e.target.value)}
            error={errors.customerId}
          >
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name || c.customerName || c.company}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card title="Items">
        <LineItemsTable
          items={form.items}
          setItems={(items) => set('items', items)}
          gstPercent={form.gstPercent}
        />
        {errors.items && (
          <p className="mt-1 text-xs text-red-600">{errors.items}</p>
        )}
      </Card>

      <Card title="Notes & Totals">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Notes"
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
          />
          <Input
            label="GST %"
            type="number"
            value={form.gstPercent}
            onChange={(e) => set('gstPercent', e.target.value)}
          />
        </div>
        <div className="mt-4 space-y-1 text-right text-sm">
          <p>
            Subtotal: <span className="font-medium">{formatCurrency(sub)}</span>
          </p>
          <p>
            GST ({form.gstPercent}%):{' '}
            <span className="font-medium">{formatCurrency(gst)}</span>
          </p>
          <p className="text-lg font-bold text-navy">
            Final Payable:{' '}
            {formatCurrency(calcGrandTotal(form.items, form.gstPercent))}
          </p>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          type="button"
          onClick={() => {
            setForm(initialForm)
            setErrors({})
          }}
        >
          Reset
        </Button>
        <Button variant="navy" type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save Bill'}
        </Button>
      </div>
    </form>
  )
}