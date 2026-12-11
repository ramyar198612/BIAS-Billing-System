
import { useEffect, useState } from 'react'

import Card from '../components/ui/Card'
import StatusBadge from '../components/ui/StatusBadge'

import { invoiceService } from '../services/invoiceService'
import { billService } from '../services/billService'
import { quotationService } from '../services/quotationService'
import { customerService } from '../services/customerService'

import { formatCurrency } from '../utils/calc'
import { useToast } from '../utils/Toast'

const getRows = (response) => {
  if (Array.isArray(response)) return response
  return response?.results || []
}

const getAmount = (value) => Number(value || 0)

const StatCard = ({ label, value }) => (
  <Card>
    <p className="text-xs uppercase tracking-wide text-slate-500">
      {label}
    </p>
    <p className="mt-1 text-2xl font-bold text-navy">
      {value}
    </p>
  </Card>
)

export default function Dashboard() {
  const notify = useToast()

  const [data, setData] = useState({
    invoices: [],
    bills: [],
    quotations: [],
    customers: []
  })

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    const loadDashboard = async () => {
      try {
        const [
          invoices,
          bills,
          quotations,
          customers
        ] = await Promise.all([
          invoiceService.list(),
          billService.list(),
          quotationService.list(),
          customerService.list()
        ])

        if (mounted) {
          setData({
            invoices: getRows(invoices),
            bills: getRows(bills),
            quotations: getRows(quotations),
            customers: getRows(customers)
          })
        }
      } catch (error) {
        if (mounted) {
          notify(error.message || 'Unable to load dashboard')
        }
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    loadDashboard()

    return () => {
      mounted = false
    }
  }, [])

  const paid = data.invoices
    .filter((invoice) => invoice.status === 'Paid')
    .reduce(
      (sum, invoice) =>
        sum + getAmount(invoice.paidAmount),
      0
    )

  const totalInvoiced = data.invoices.reduce(
    (sum, invoice) =>
      sum + getAmount(invoice.totalAmount ?? invoice.amount),
    0
  )

  const totalPaid = data.invoices.reduce(
    (sum, invoice) =>
      sum + getAmount(invoice.paidAmount),
    0
  )

  const unpaid = Math.max(0, totalInvoiced - totalPaid)

  if (loading) {
    return (
      <p className="text-sm text-slate-500">
        Loading dashboard…
      </p>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total Invoices"
          value={data.invoices.length}
        />

        <StatCard
          label="Total Bills"
          value={data.bills.length}
        />

        <StatCard
          label="Total Quotations"
          value={data.quotations.length}
        />

        <StatCard
          label="Total Customers"
          value={data.customers.length}
        />

        <StatCard
          label="Paid Amount"
          value={formatCurrency(paid)}
        />

        <StatCard
          label="Unpaid Amount"
          value={formatCurrency(unpaid)}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Recent Invoices">
          <ul className="divide-y">
            {data.invoices.slice(0, 5).map((invoice) => (
              <li
                key={invoice.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {invoice.invoiceNumber || '—'}
                  </p>

                  <p className="text-xs text-slate-500">
                    {invoice.customer || invoice.customerName || '—'}
                    {' · '}
                    {invoice.invoiceDate || '—'}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span>
                    {formatCurrency(
                      invoice.totalAmount ?? invoice.amount
                    )}
                  </span>

                  <StatusBadge status={invoice.status} />
                </div>
              </li>
            ))}

            {data.invoices.length === 0 && (
              <li className="py-4 text-sm text-slate-500">
                No invoices available.
              </li>
            )}
          </ul>
        </Card>

        <Card title="Recent Quotations">
          <ul className="divide-y">
            {data.quotations.slice(0, 5).map((quotation) => (
              <li
                key={quotation.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {quotation.quotationNumber || '—'}
                  </p>

                  <p className="text-xs text-slate-500">
                    {quotation.customer || quotation.customerName || '—'}
                    {' · '}
                    {quotation.quotationDate || '—'}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span>
                    {formatCurrency(
                      quotation.totalAmount ?? quotation.amount
                    )}
                  </span>

                  <StatusBadge status={quotation.status} />
                </div>
              </li>
            ))}

            {data.quotations.length === 0 && (
              <li className="py-4 text-sm text-slate-500">
                No quotations available.
              </li>
            )}
          </ul>
        </Card>
      </div>

      <Card title="Monthly Billing Summary">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">
              Invoiced
            </p>

            <p className="text-xl font-bold">
              {formatCurrency(totalInvoiced)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Collected
            </p>

            <p className="text-xl font-bold text-green-600">
              {formatCurrency(totalPaid)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Outstanding
            </p>

            <p className="text-xl font-bold text-red-600">
              {formatCurrency(unpaid)}
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}
