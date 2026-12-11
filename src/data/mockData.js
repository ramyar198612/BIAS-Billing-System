export const customers = [
  {
    id: 1,
    name: 'Arun Kumar',
    company: 'Arun Traders',
    email: 'arun@aruntraders.com',
    mobile: '9876543210',
    address: '12 Market Road',
    state: 'Tamil Nadu',
    country: 'India',
    gstin: '33ABCDE1234F1Z5'
  },
  {
    id: 2,
    name: 'Priya Sharma',
    company: 'Sharma Enterprises',
    email: 'priya@sharma.co.in',
    mobile: '9812345678',
    address: '45 MG Road',
    state: 'Karnataka',
    country: 'India',
    gstin: '29XYZAB5678K1Z2'
  },
  {
    id: 3,
    name: 'Rahul Verma',
    company: 'Verma Solutions',
    email: 'rahul@verma.in',
    mobile: '9911223344',
    address: '7 Park Street',
    state: 'Maharashtra',
    country: 'India',
    gstin: '27LMNOP9012Q1Z8'
  }
]

export const invoices = [
  {
    id: 1,
    invoiceNumber: 'INV-2026-001',
    invoiceDate: '2026-02-03',
    customer: 'Arun Traders',
    customerId: 1,
    amount: 23600,
    status: 'Paid',
    gst: 18
  },
  {
    id: 2,
    invoiceNumber: 'INV-2026-002',
    invoiceDate: '2026-02-10',
    customer: 'Sharma Enterprises',
    customerId: 2,
    amount: 11800,
    status: 'Unpaid',
    gst: 18
  },
  {
    id: 3,
    invoiceNumber: 'INV-2026-003',
    invoiceDate: '2026-02-14',
    customer: 'Verma Solutions',
    customerId: 3,
    amount: 5900,
    status: 'Partially Paid',
    gst: 18
  }
]

export const bills = [
  {
    id: 1,
    billNumber: 'BILL-2026-001',
    billDate: '2026-02-05',
    customer: 'Arun Traders',
    customerId: 1,
    amount: 11800,
    gst: 18,
    status: 'Paid'
  },
  {
    id: 2,
    billNumber: 'BILL-2026-002',
    billDate: '2026-02-12',
    customer: 'Verma Solutions',
    customerId: 3,
    amount: 4720,
    gst: 18,
    status: 'Unpaid'
  }
]

export const manualBills = [
  {
    id: 1,
    billNumber: 'MB-2026-001',
    billDate: '2026-02-08',
    customer: 'Sharma Enterprises',
    customerId: 2,
    amount: 2360,
    status: 'Paid'
  },
  {
    id: 2,
    billNumber: 'MB-2026-002',
    billDate: '2026-02-16',
    customer: 'Arun Traders',
    customerId: 1,
    amount: 5900,
    status: 'Unpaid'
  }
]

export const quotations = [
  {
    id: 1,
    quotationNumber: 'QT-2026-001',
    quotationDate: '2026-02-01',
    validityDate: '2026-03-01',
    customer: 'Arun Traders',
    customerId: 1,
    amount: 35400,
    status: 'Sent'
  },
  {
    id: 2,
    quotationNumber: 'QT-2026-002',
    quotationDate: '2026-02-09',
    validityDate: '2026-03-09',
    customer: 'Sharma Enterprises',
    customerId: 2,
    amount: 17700,
    status: 'Draft'
  },
  {
    id: 3,
    quotationNumber: 'QT-2026-003',
    quotationDate: '2026-02-15',
    validityDate: '2026-03-15',
    customer: 'Verma Solutions',
    customerId: 3,
    amount: 8850,
    status: 'Accepted'
  }
]