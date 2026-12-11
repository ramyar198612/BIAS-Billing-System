import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Button from '../components/ui/Button'
import LineItemsTable from '../components/LineItemsTable'
import { customerService } from '../services/customerService'
import { invoiceService } from '../services/invoiceService'
import {
  calcSubtotal,
  calcGst,
  calcGrandTotal,
  formatCurrency,
  todayISO
} from '../utils/calc'
import { useToast } from '../utils/Toast'

const initialForm = {
  invoiceNumber: `INV-${new Date().getFullYear()}-${String(
    Date.now()
  ).slice(-3)}`,
  invoiceDate: todayISO(),
  customerId: '',
  email: '',
  mobile: '',
  address: '',
  country: 'India',
  paymentInfo: 'Bank Transfer – A/C 1234567890',
  gstPercent: 18,
  items: [{ id: 1, description: '', quantity: 1, rate: 0 }]
}

export default function CreateInvoice() {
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

  const onCustomer = (id) => {
    const c = customers.find((x) => x.id === Number(id))
    if (c) {
      setForm((f) => ({
        ...f,
        customerId: id,
        email: c.email,
        mobile: c.mobile,
        address: c.address,
        country: c.country
      }))
    } else {
      set('customerId', id)
    }
  }

  const validate = () => {
    const e = {}
    if (!form.customerId) e.customerId = 'Customer is required'
    if (!form.invoiceDate) e.invoiceDate = 'Invoice date is required'
    if (!form.items.some((i) => i.description.trim()))
      e.items = 'Add at least one line item'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const resetForm = () => {
    setForm(initialForm)
    setErrors({})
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
      await invoiceService.create({
        ...form,
        customerCompany: selected?.company || '',
        items: form.items.map((i) => ({
          ...i,
          quantity: Number(i.quantity),
          rate: Number(i.rate)
        }))
      })
      notify('Invoice created successfully')
      setTimeout(() => navigate('/invoices'), 600)
    } catch (err) {
      notify(err.message || 'Failed to create invoice', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const sub = calcSubtotal(form.items)
  const gst = calcGst(sub, form.gstPercent)

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card title="Invoice Details">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Invoice Number"
            value={form.invoiceNumber}
            onChange={(e) => set('invoiceNumber', e.target.value)}
          />
          <Input
            label="Invoice Date"
            type="date"
            value={form.invoiceDate}
            onChange={(e) => set('invoiceDate', e.target.value)}
            error={errors.invoiceDate}
          />
        </div>
      </Card>

      <Card title="Customer Information">
        <div className="grid gap-4 md:grid-cols-2">
          <Select
            label="Customer"
            value={form.customerId}
            onChange={(e) => onCustomer(e.target.value)}
            error={errors.customerId}
          >
            <option value="">Select customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company} — {c.name}
              </option>
            ))}
          </Select>
          <Input
            label="Email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
          />
          <Input
            label="Mobile"
            value={form.mobile}
            onChange={(e) => set('mobile', e.target.value)}
          />
          <Input
            label="Country"
            value={form.country}
            onChange={(e) => set('country', e.target.value)}
          />
          <Input
            label="Address"
            value={form.address}
            onChange={(e) => set('address', e.target.value)}
            className="md:col-span-2"
          />
        </div>
      </Card>

      <Card title="Line Items">
        <LineItemsTable
          items={form.items}
          setItems={(items) => set('items', items)}
          gstPercent={form.gstPercent}
        />
        {errors.items && (
          <p className="mt-1 text-xs text-red-600">{errors.items}</p>
        )}
      </Card>

      <Card title="Totals & Payment">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3">
            <Input
              label="Payment Information"
              value={form.paymentInfo}
              onChange={(e) => set('paymentInfo', e.target.value)}
            />
            <Input
              label="GST %"
              type="number"
              value={form.gstPercent}
              onChange={(e) => set('gstPercent', e.target.value)}
            />
          </div>
          <div className="space-y-1 text-sm md:text-right">
            <p>
              Subtotal:{' '}
              <span className="font-medium">{formatCurrency(sub)}</span>
            </p>
            <p>
              GST ({form.gstPercent}%):{' '}
              <span className="font-medium">{formatCurrency(gst)}</span>
            </p>
            <p className="text-lg font-bold text-navy">
              Grand Total:{' '}
              {formatCurrency(calcGrandTotal(form.items, form.gstPercent))}
            </p>
          </div>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={resetForm} type="button">
          Reset
        </Button>
        <Button variant="navy" type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save Invoice'}
        </Button>
      </div>
    </form>
  )
}