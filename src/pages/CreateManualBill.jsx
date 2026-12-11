
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../components/ui/Card'
import Input from '../components/ui/Input'
import Select from '../components/ui/Select'
import Button from '../components/ui/Button'
import { customerService } from '../services/customerService'
import { manualBillService } from '../services/billService'
import { todayISO, formatCurrency } from '../utils/calc'
import { useToast } from '../utils/Toast'

const initialForm = {
  billNumber: `MB-${new Date().getFullYear()}-${String(Date.now()).slice(-3)}`,
  billDate: todayISO(),
  customerId: '',
  customerName: '',
  customerMobile: '',
  description: '',
  amount: 0,
  status: 'Unpaid'
}

export default function CreateManualBill() {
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
    setForm((current) => ({ ...current, [key]: value }))
  }

  const onCustomer = (id) => {
    const customer = customers.find((item) => item.id === Number(id))

    if (customer) {
      setForm((current) => ({
        ...current,
        customerId: id,
        customerName: customer.name || '',
        customerMobile: customer.mobile || ''
      }))
    } else {
      setForm((current) => ({
        ...current,
        customerId: id,
        customerName: '',
        customerMobile: ''
      }))
    }
  }

  const validate = () => {
    const validationErrors = {}

    if (!form.customerId) {
      validationErrors.customerId = 'Customer is required'
    }

    if (!form.customerName.trim()) {
      validationErrors.customerName = 'Customer name is required'
    }

    if (!form.billDate) {
      validationErrors.billDate = 'Bill date is required'
    }

    if (!form.description.trim()) {
      validationErrors.description = 'Description is required'
    }

    if (Number(form.amount) <= 0) {
      validationErrors.amount = 'Amount must be greater than zero'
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
      await manualBillService.create({
        billNumber: form.billNumber,
        billDate: form.billDate,
        customerId: Number(form.customerId),
        customerName: form.customerName,
        customerMobile: form.customerMobile,
        description: form.description,
        amount: Number(form.amount),
        status: form.status
      })

      notify('Manual bill created successfully')
      setTimeout(() => navigate('/manual-bills'), 600)
    } catch (error) {
      notify(error.message || 'Failed to create manual bill', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <Card title="Manual Bill Details">
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            label="Bill Number"
            value={form.billNumber}
            onChange={(event) => set('billNumber', event.target.value)}
          />

          <Input
            label="Bill Date"
            type="date"
            value={form.billDate}
            onChange={(event) => set('billDate', event.target.value)}
            error={errors.billDate}
          />

          <Select
            label="Select Customer"
            value={form.customerId}
            onChange={(event) => onCustomer(event.target.value)}
            error={errors.customerId}
          >
            <option value="">Select customer</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name}
                {customer.company ? ` - ${customer.company}` : ''}
              </option>
            ))}
          </Select>

          <Input
            label="Customer Name"
            value={form.customerName}
            onChange={(event) => set('customerName', event.target.value)}
            error={errors.customerName}
          />

          <Input
            label="Customer Mobile"
            value={form.customerMobile}
            onChange={(event) => set('customerMobile', event.target.value)}
          />

          <Select
            label="Payment Status"
            value={form.status}
            onChange={(event) => set('status', event.target.value)}
          >
            <option value="Unpaid">Unpaid</option>
            <option value="Paid">Paid</option>
            <option value="Partially Paid">Partially Paid</option>
          </Select>
        </div>
      </Card>

      <Card title="Bill Amount">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Description"
            value={form.description}
            onChange={(event) => set('description', event.target.value)}
            error={errors.description}
          />

          <Input
            label="Amount (₹)"
            type="number"
            min="0"
            value={form.amount}
            onChange={(event) => set('amount', event.target.value)}
            error={errors.amount}
          />
        </div>

        <p className="mt-3 text-right text-sm">
          Payable Amount:{' '}
          <span className="font-bold text-navy">
            {formatCurrency(form.amount)}
          </span>
        </p>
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
          {submitting ? 'Saving…' : 'Save Manual Bill'}
        </Button>
      </div>
    </form>
  )
}
