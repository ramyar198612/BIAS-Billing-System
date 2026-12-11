
import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import { isAuthenticated } from './services/api'

import Dashboard from './pages/Dashboard'
import CreateInvoice from './pages/CreateInvoice'
import ViewInvoices from './pages/ViewInvoices'
import PaymentEntry from './pages/PaymentEntry'
import CreateBill from './pages/CreateBill'
import ViewBills from './pages/ViewBills'
import CreateManualBill from './pages/CreateManualBill'
import ManualBills from './pages/ManualBills'
import CreateQuotation from './pages/CreateQuotation'
import ViewQuotations from './pages/ViewQuotations'
import Customers from './pages/Customers'
import MonthlyInvoiceReport from './pages/MonthlyInvoiceReport'

function ProtectedLayout() {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />
  }

  return <Layout />
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          isAuthenticated() ? <Navigate to="/" replace /> : <Login />
        }
      />
      <Route
      path="/register"
      element={
        isAuthenticated() ? <Navigate to="/" replace /> : <Register />
      }
      />
      <Route
   path="/forgot-password"
   element={
    isAuthenticated() ? <Navigate to="/" replace /> : <ForgotPassword />
    }
  />

  <Route
   path="/reset-password"
    element={<ResetPassword />}
  />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/invoices/create" element={<CreateInvoice />} />
        <Route path="/invoices" element={<ViewInvoices />} />
        <Route
       path="/invoices/:invoiceId/payment"
       element={<PaymentEntry />}
       />
        <Route path="/bills/create" element={<CreateBill />} />
        <Route path="/bills" element={<ViewBills />} />
        <Route path="/manual-bills/create" element={<CreateManualBill />} />
        <Route path="/manual-bills" element={<ManualBills />} />
        <Route path="/quotations/create" element={<CreateQuotation />} />
        <Route path="/quotations" element={<ViewQuotations />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/reports/monthly" element={<MonthlyInvoiceReport />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
