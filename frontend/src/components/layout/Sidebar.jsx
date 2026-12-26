import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Boxes,
  ChevronLeft,
  ChevronRight,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Package,
  ShoppingCart,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Operations',
    items: [
      { to: '/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'Catalog & Stock',
    items: [
      { to: '/products', label: 'Products', icon: Package },
      { to: '/categories', label: 'Categories', icon: FolderTree },
      { to: '/inventory', label: 'Inventory', icon: Boxes },
    ],
  },
  {
    label: 'Insights',
    items: [{ to: '/analytics', label: 'Analytics', icon: BarChart3 }],
  },
];

export function Sidebar({ isOpen, onClose, collapsed = false, onToggleCollapse }) {
  const { user, logout } = useAuth();

  return (
    <>
      {isOpen ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-navy-950/50 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
        />
      ) : null}

      <aside
        aria-label="Workspace sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-navy-800/80 bg-gradient-to-b from-navy-900 to-navy-950 text-slate-100 transition-all duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'w-64 lg:w-[76px]' : 'w-64'}`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-16 shrink-0 items-center border-b border-navy-800/90 ${
            collapsed ? 'justify-between px-4 lg:justify-center lg:px-2' : 'justify-between px-5'
          }`}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <img
              src="/retailq-logo.svg"
              alt="RetailQ logo"
              width={36}
              height={36}
              loading="eager"
              className="h-9 w-9 shrink-0 rounded-xl shadow-sm ring-1 ring-white/15"
            />
            <div className={collapsed ? 'lg:hidden' : 'block'}>
              <span className="font-display text-base font-bold tracking-tight text-white">
                RetailQ
              </span>
              <p className="text-[11px] font-medium text-navy-200/80">Operations Console</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-navy-200 hover:bg-navy-800 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav aria-label="Primary navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p
                className={`mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-navy-300/70 ${
                  collapsed ? 'lg:hidden' : 'block'
                }`}
              >
                {group.label}
              </p>
              {collapsed ? (
                <div className="mx-auto mb-2 hidden h-px w-8 bg-navy-800 lg:block" />
              ) : null}

              <div className="space-y-1">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={onClose}
                    title={collapsed ? label : undefined}
                    aria-label={label}
                    className={({ isActive }) =>
                      `group relative flex items-center rounded-lg py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
                        collapsed ? 'gap-3 px-3 lg:justify-center lg:px-2' : 'gap-3 px-3'
                      } ${
                        isActive
                          ? 'bg-navy-700/90 text-white shadow-sm ring-1 ring-white/10'
                          : 'text-navy-100/80 hover:bg-navy-800/80 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-sky-400"
                          />
                        ) : null}
                        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        <span className={collapsed ? 'lg:hidden' : 'truncate'}>{label}</span>
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer Collapse + User Card */}
        <div className="space-y-2.5 border-t border-navy-800/90 p-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`hidden w-full items-center rounded-lg px-3 py-2 text-xs font-medium text-navy-200 transition hover:bg-navy-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 lg:flex ${
              collapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            {!collapsed ? <span>Collapse Sidebar</span> : null}
            {collapsed ? (
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <div
            className={`flex items-center rounded-xl bg-navy-950/60 p-2.5 ring-1 ring-white/5 ${
              collapsed ? 'gap-3 lg:justify-center lg:p-2' : 'gap-3'
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-700 text-xs font-bold uppercase text-white ring-1 ring-white/15">
              {(user?.username || 'S').slice(0, 2)}
            </div>
            <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : 'block'}`}>
              <p className="truncate text-xs font-semibold text-white">
                {user?.username || 'Staff'}
              </p>
              <p className="truncate text-[11px] text-navy-300/80">
                {user?.userId ? `ID #${user.userId}` : 'Authenticated'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={logout}
            title={collapsed ? 'Sign Out' : undefined}
            aria-label="Sign Out"
            className={`flex w-full items-center justify-center gap-2 rounded-lg border border-navy-700/80 bg-navy-800/70 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-navy-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60 ${
              collapsed ? 'lg:px-2' : ''
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className={collapsed ? 'lg:hidden' : 'inline'}>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
