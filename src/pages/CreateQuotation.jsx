
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Button from '../components/ui/Button'
import LineItemsTable from '../components/LineItemsTable'
import { customerService } from '../services/customerService'
import { quotationService } from '../services/quotationService'
import {
  calcSubtotal,
  calcGst,
  calcGrandTotal,
  formatCurrency,
  todayISO
} from '../utils/calc'
import { useToast } from '../utils/Toast'

const addDays = (iso, days) => {
  const date = new Date(`${iso}T00:00:00`)
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

const initialForm = {
  quotationDate: todayISO(),
  validityDate: addDays(todayISO(), 30),
  customerId: '',
  gstPercent: 18,
  status: 'Draft',
  notes: '',
  items: [{ id: 1, description: '', quantity: 1, rate: 0 }]
}

export default function CreateQuotation() {
  const notify = useToast()
  const navigate = useNavigate()

  const [customers, setCustomers] = useState([])
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    customerService.list()
      .then(setCustomers)
      .catch(() => notify('Unable to load customers', 'error'))
  }, [])

  const set = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value
    }))
  }

  const validate = () => {
    const validationErrors = {}

    if (!form.customerId) {
      validationErrors.customerId = 'Customer is required'
    }

    if (!form.quotationDate) {
      validationErrors.quotationDate = 'Quotation date is required'
    }

    if (!form.validityDate) {
      validationErrors.validityDate = 'Validity date is required'
    } else if (
      form.quotationDate &&
      form.validityDate < form.quotationDate
    ) {
      validationErrors.validityDate =
        'Validity date cannot be before quotation date'
    }

    const validItems = form.items.filter(
      (item) => item.description.trim()
    )

    if (validItems.length === 0) {
      validationErrors.items = 'Add at least one line item'
    }

    if (
      validItems.some(
        (item) =>
          Number(item.quantity) <= 0 ||
          Number(item.rate) < 0
      )
    ) {
      validationErrors.items =
        'Quantity must be greater than zero and rate cannot be negative'
    }

    if (
      Number(form.gstPercent) < 0 ||
      Number(form.gstPercent) > 100
    ) {
      validationErrors.gstPercent = 'Enter a valid GST percentage'
    }

    setErrors(validationErrors)
    return Object.keys(validationErrors).length === 0
  }

  const submit = async (event) => {
    event.preventDefault()

    if (!validate()) {
      notify('Please fix the highlighted fields', 'error')
      return
    }

    setSubmitting(true)

    try {
      const payload = {
        quotationDate: form.quotationDate,
        validityDate: form.validityDate,
        customerId: Number(form.customerId),
        gstPercent: Number(form.gstPercent),
        status: form.status,
        notes: form.notes,
        items: form.items
          .filter((item) => item.description.trim())
          .map((item) => ({
            description: item.description.trim(),
            quantity: Number(item.quantity),
            rate: Number(item.rate)
          }))
      }

      await quotationService.create(payload)

      notify('Quotation created successfully')
      setTimeout(() => navigate('/quotations'), 600)
    } catch (error) {
      notify(error.message || 'Failed to create quotation', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const subtotal = calcSubtotal(form.items)
  const gst = calcGst(subtotal, form.gstPercent)

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card title="Quotation Details">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Quotation Date"
            type="date"
            value={form.quotationDate}
            onChange={(event) => set('quotationDate', event.target.value)}
            error={errors.quotationDate}
          />

          <Input
            label="Validity Date"
            type="date"
            value={form.validityDate}
            min={form.quotationDate}
            onChange={(event) => set('validityDate', event.target.value)}
            error={errors.validityDate}
          />
        </div>
      </Card>

      <Card title="Customer Information">
        <div className="grid gap-4 md:grid-cols-2">
          <Select
            label="Customer"
            value={form.customerId}
            onChange={(event) => set('customerId', event.target.value)}
            error={errors.customerId}
          >
            <option value="">Select customer</option>

            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
                {customer.company ? ` — ${customer.company}` : ''}
              </option>
            ))}
          </Select>

          <Select
            label="Status"
            value={form.status}
            onChange={(event) => set('status', event.target.value)}
          >
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
            <option value="Expired">Expired</option>
          </Select>
        </div>
      </Card>

      <Card title="Line Items">
        <LineItemsTable
          items={form.items}
          setItems={(items) => set('items', items)}
          gstPercent={form.gstPercent}
        />

        {errors.items && (
          <p className="mt-2 text-xs text-red-600">
            {errors.items}
          </p>
        )}
      </Card>

      <Card title="Notes & Totals">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Notes"
            value={form.notes}
            onChange={(event) => set('notes', event.target.value)}
          />

          <Input
            label="GST %"
            type="number"
            min="0"
            max="100"
            value={form.gstPercent}
            onChange={(event) => set('gstPercent', event.target.value)}
            error={errors.gstPercent}
          />
        </div>

        <div className="mt-4 space-y-1 text-right text-sm">
          <p>
            Subtotal:{' '}
            <span className="font-medium">
              {formatCurrency(subtotal)}
            </span>
          </p>

          <p>
            GST ({form.gstPercent}%):{' '}
            <span className="font-medium">
              {formatCurrency(gst)}
            </span>
          </p>

          <p className="text-lg font-bold text-navy">
            Total Amount:{' '}
            {formatCurrency(
              calcGrandTotal(form.items, form.gstPercent)
            )}
          </p>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          type="button"
          onClick={() => {
            setForm({
              ...initialForm,
              items: [
                { id: Date.now(), description: '', quantity: 1, rate: 0 }
              ]
            })
            setErrors({})
          }}
        >
          Reset
        </Button>

        <Button variant="navy" type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save Quotation'}
        </Button>
      </div>
    </form>
  )
}
