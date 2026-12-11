export const calcLineTotal = (item) =>
  Number(item.quantity || 0) * Number(item.rate || 0)

export const calcSubtotal = (items) =>
  items.reduce((sum, it) => sum + calcLineTotal(it), 0)

export const calcGst = (subtotal, gstPercent) =>
  (subtotal * Number(gstPercent || 0)) / 100

export const calcGrandTotal = (items, gstPercent) => {
  const sub = calcSubtotal(items)
  return sub + calcGst(sub, gstPercent)
}

export const formatCurrency = (n) =>
  `₹${Number(n || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`

export const todayISO = () => new Date().toISOString().slice(0, 10)