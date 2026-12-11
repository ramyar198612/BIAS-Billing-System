
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  FilePlus2,
  FileText,
  Receipt,
  ClipboardList,
  Users,
  BarChart3,
  LogOut,
  Building2,
  Menu
} from 'lucide-react'
import { useState } from 'react'
import { useToast } from '../utils/Toast'
import { logout as apiLogout } from '../services/api'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/invoices/create', label: 'Create Invoice', icon: FilePlus2 },
  { to: '/invoices', label: 'View Invoices', icon: FileText },
  { to: '/bills/create', label: 'Create Bill', icon: Receipt },
  { to: '/bills', label: 'View Bills', icon: Receipt },
  { to: '/manual-bills/create', label: 'Create Manual Bill', icon: ClipboardList },
  { to: '/manual-bills', label: 'Manual Bills', icon: ClipboardList },
  { to: '/quotations/create', label: 'Create Quotation', icon: FilePlus2 },
  { to: '/quotations', label: 'View Quotations', icon: FileText },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/reports/monthly', label: 'Monthly Invoice Report', icon: BarChart3 }
]

export default function Layout() {
  const navigate = useNavigate()
  const notify = useToast()
  const [mobileOpen, setMobileOpen] = useState(false)

  // Logout handler
  const handleLogout = async () => {
    try {
      await apiLogout()
      notify('Logged out successfully')
    } catch (error) {
      notify(error.message || 'Logout completed')
    } finally {
      navigate('/login', { replace: true })
    }
  }

  const SidebarContent = (
    <>
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-4">
        <Building2 className="text-white" size={22} />
        <div>
          <p className="text-sm font-bold text-white">BIAS</p>
          <p className="text-[10px] uppercase tracking-wide text-slate-400">
            Vetri IT Systems
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `mb-0.5 flex items-center gap-2 rounded-md px-3 py-2 text-sm transition ${
                isActive
                  ? 'bg-white/10 font-semibold text-white'
                  : 'hover:bg-white/5'
              }`
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        onClick={handleLogout}
        className="flex items-center gap-2 border-t border-white/10 px-4 py-3 text-sm text-slate-300 hover:bg-white/5"
      >
        <LogOut size={16} />
        Logout
      </button>
    </>
  )

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 flex-col bg-navy text-slate-200 md:flex">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="flex w-64 flex-col bg-navy text-slate-200">
            {SidebarContent}
          </div>

          <div
            className="flex-1 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b bg-white px-4 py-3 md:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded p-1 text-slate-600 hover:bg-slate-100 md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>

            <h1 className="text-sm font-semibold text-navy md:text-base">
              Billing, Invoice &amp; Accounting System
            </h1>
          </div>

          <div className="text-xs text-slate-500">Admin</div>
        </header>

        <div className="flex-1 p-4 md:p-6">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
