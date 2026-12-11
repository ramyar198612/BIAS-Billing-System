
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import { invoiceService } from '../services/invoiceService'
import { billService } from '../services/billService'
import { formatCurrency } from '../utils/calc'
import { useToast } from '../utils/Toast'
export default function PaymentEntry() {
  const { invoiceId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()

  const [invoice, setInvoice] = useState(null)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [billDate, setBillDate] = useState(
    new Date().toISOString().slice(0, 10)
  )
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadInvoice()
  }, [invoiceId])

  const loadInvoice = async () => {
    try {
      const data = await invoiceService.get(invoiceId)
      setInvoice(data)
    } catch (error) {
      toast.error('Unable to load invoice')
    } finally {
      setLoading(false)
    }
  }

  const total = Number(invoice?.totalAmount ?? invoice?.total_amount ?? 0)
  const paid = Number(invoice?.paidAmount ?? invoice?.paid_amount ?? 0)
  const pending = Math.max(total - paid, 0)

  const handleSubmit = async (e) => {
    e.preventDefault()

    const amount = Number(paymentAmount)

    if (!amount || amount <= 0) {
      toast.error('Enter a valid payment amount')
      return
    }

    if (amount > pending) {
      toast.error('Payment cannot exceed pending amount')
      return
    }

    setSaving(true)

    try {
      await billService.create({
        invoiceId: invoice.id,
        paymentAmount: amount,
        billDate,
        notes,
      })

      toast.success('Payment recorded successfully')
      navigate('/bills')
    } catch (error) {
      toast.error('Payment could not be recorded')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <p>Loading invoice...</p>
  if (!invoice) return <p>Invoice not found.</p>

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Payment Entry</h1>
        <p className="text-sm text-gray-500">
          Record a payment against an invoice
        </p>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Invoice Number</p>
            <p className="font-semibold">{invoice.invoiceNumber || invoice.invoice_number}</p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Customer</p>
            <p className="font-semibold">
              {invoice.customerName || invoice.customer_name || invoice.customer?.name || '-'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Invoice Total</p>
            <p className="font-semibold">{formatCurrency(total)}</p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Paid Before This Payment</p>
            <p className="font-semibold text-green-600">
              {formatCurrency(paid)}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Pending Amount</p>
            <p className="font-semibold text-red-600">
              {formatCurrency(pending)}
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="text-lg font-semibold">New Payment Details</h2>

          <div>
            <label className="block text-sm font-medium mb-1">
              Payment Amount
            </label>
            <Input
              type="number"
              value={paymentAmount}
              onChange={(e) => setPaymentAmount(e.target.value)}
              placeholder="Enter payment amount"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Bill Date
            </label>
            <Input
              type="date"
              value={billDate}
              onChange={(e) => setBillDate(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Payment notes"
              className="w-full border rounded-lg p-3"
            />
          </div>

          <div className="flex gap-3">
            <Button type="submit" disabled={saving || pending <= 0}>
              {saving ? 'Saving...' : 'Record Payment'}
            </Button>

            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate('/invoices')}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
