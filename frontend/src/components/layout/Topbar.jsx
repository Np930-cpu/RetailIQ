import { Link, useLocation } from 'react-router-dom';
import {
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const ROUTE_META = [
  { match: /^\/dashboard/, section: 'Overview', title: 'Dashboard' },
  { match: /^\/orders\/new/, section: 'Operations', title: 'Create Order' },
  { match: /^\/orders\/\d+\/edit/, section: 'Operations', title: 'Edit Order' },
  { match: /^\/orders\/\d+\/receipt/, section: 'Operations', title: 'Order Receipt' },
  { match: /^\/orders\/\d+/, section: 'Operations', title: 'Order Details' },
  { match: /^\/orders/, section: 'Operations', title: 'Orders' },
  { match: /^\/products\/\d+/, section: 'Catalog', title: 'Product Details' },
  { match: /^\/products/, section: 'Catalog', title: 'Products' },
  { match: /^\/categories/, section: 'Catalog', title: 'Categories' },
  { match: /^\/inventory/, section: 'Catalog', title: 'Inventory & Stock' },
  { match: /^\/customers\/\d+/, section: 'Operations', title: 'Customer Profile' },
  { match: /^\/customers/, section: 'Operations', title: 'Customers' },
  { match: /^\/analytics/, section: 'Insights', title: 'Analytics & Reports' },
];

export function Topbar({ sidebarOpen, onOpenSidebar, sidebarCollapsed, onToggleCollapse }) {
  const { pathname } = useLocation();
  const { user, isStaffAccess, logout } = useAuth();

  const current = ROUTE_META.find((item) => item.match.test(pathname)) || {
    section: 'Workspace',
    title: 'RetailQ',
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-expanded={sidebarOpen}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-500/40 lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!sidebarCollapsed}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-500/40 lg:inline-flex"
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-sm">
          <span className="hidden font-medium text-slate-400 sm:inline">{current.section}</span>
          <ChevronRight className="hidden h-3.5 w-3.5 text-slate-300 sm:inline" aria-hidden="true" />
          <span className="font-display font-semibold text-slate-900">{current.title}</span>
        </nav>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        {isStaffAccess === false ? (
          <span
            title="Some management APIs returned 403 Forbidden. Staff/admin privileges are required."
            className="hidden items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20 sm:inline-flex"
          >
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Read-Only User
          </span>
        ) : isStaffAccess === true ? (
          <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20 sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Staff Verified
          </span>
        ) : null}

        <Link to="/orders/new" className="btn-primary">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">New Order</span>
        </Link>

        <div className="hidden items-center gap-2.5 border-l border-slate-200 pl-3 md:flex">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-navy-800 text-xs font-bold uppercase text-white">
            {(user?.username || 'S').slice(0, 2)}
          </div>
          <div className="text-left leading-tight">
            <p className="text-xs font-semibold text-slate-900">{user?.username || 'Staff'}</p>
            <p className="text-[11px] text-slate-500">RetailQ RMS</p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          title="Sign Out"
          aria-label="Sign Out"
          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 md:hidden"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
