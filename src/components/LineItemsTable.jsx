import { Trash2, Plus } from 'lucide-react'
import Input from './ui/Input'
import Button from './ui/Button'
import { calcLineTotal, formatCurrency } from '../utils/calc'

export default function LineItemsTable({ items, setItems, gstPercent }) {
  const update = (idx, field, value) =>
    setItems(items.map((it, i) => (i === idx ? { ...it, [field]: value } : it)))

  const add = () =>
    setItems([
      ...items,
      { id: Date.now() + Math.random(), description: '', quantity: 1, rate: 0 }
    ])

  const remove = (idx) => {
    if (items.length === 1) return
    setItems(items.filter((_, i) => i !== idx))
  }

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[500px] text-sm">
          <thead>
            <tr className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <th className="px-2 py-2 text-left">Description</th>
              <th className="w-24 px-2 py-2 text-left">Qty</th>
              <th className="w-32 px-2 py-2 text-left">Rate</th>
              <th className="w-32 px-2 py-2 text-right">Amount</th>
              <th className="w-12" />
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={it.id} className="border-b last:border-0">
                <td className="px-2 py-1">
                  <Input
                    value={it.description}
                    onChange={(e) => update(idx, 'description', e.target.value)}
                    placeholder="Item / service"
                  />
                </td>
                <td className="px-2 py-1">
                  <Input
                    type="number"
                    min="1"
                    value={it.quantity}
                    onChange={(e) => update(idx, 'quantity', e.target.value)}
                  />
                </td>
                <td className="px-2 py-1">
                  <Input
                    type="number"
                    min="0"
                    value={it.rate}
                    onChange={(e) => update(idx, 'rate', e.target.value)}
                  />
                </td>
                <td className="px-2 py-1 text-right font-medium">
                  {formatCurrency(calcLineTotal(it))}
                </td>
                <td className="px-2 py-1 text-center">
                  <button
                    type="button"
                    onClick={() => remove(idx)}
                    className="text-red-500 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={items.length === 1}
                    aria-label="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Button variant="outline" onClick={add} type="button">
        <Plus size={16} /> Add Item
      </Button>
      {gstPercent !== undefined && (
        <p className="text-xs text-slate-400">
          GST {gstPercent}% applied on subtotal at totals section.
        </p>
      )}
    </div>
  )
}