import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  LineChart,
  Lock,
  Package,
  ReceiptText,
  ShieldCheck,
  ShoppingCart,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta';

const CORE_CAPABILITIES = [
  {
    icon: Package,
    tone: 'bg-blue-50 text-blue-700 border-blue-100',
    title: 'Product & Category Management',
    description:
      'Organize active and inactive merchandise with unique SKUs, category taxonomy, selling and cost prices, and reorder level thresholds.',
  },
  {
    icon: ClipboardCheck,
    tone: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    title: 'Transactional Order Lifecycle',
    description:
      'Create staff-managed orders with line-item price and cost snapshots. Completing an order atomically deducts stock; cancelling restores it.',
  },
  {
    icon: TrendingUp,
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    title: 'Sales & Profit Analytics',
    description:
      'Monitor revenue, net profit, average order value, monthly trends, category breakdowns, top-selling items, and inventory valuation.',
  },
  {
    icon: BarChart3,
    tone: 'bg-amber-50 text-amber-700 border-amber-100',
    title: 'Inventory Ledger & Alerts',
    description:
      'Track every stock-in and stock-out movement with row-level locking, audit notes, low-stock warnings, and out-of-stock reporting.',
  },
  {
    icon: ReceiptText,
    tone: 'bg-slate-100 text-navy-800 border-slate-200',
    title: 'Permanent Receipt Issuance',
    description:
      'Issue unique invoice and receipt numbers strictly for completed orders using stored order-item pricing, with full reprint tracking.',
  },
  {
    icon: Users,
    tone: 'bg-sky-50 text-sky-700 border-sky-100',
    title: 'Customer Directory',
    description:
      'Maintain verified customer contact details, addresses, and active status records integrated directly with billing and order history.',
  },
];

const SERVICE_MODULES = [
  {
    icon: Lock,
    tone: 'bg-indigo-50 text-indigo-700 border-indigo-100',
    badge: 'Security',
    title: 'Authentication',
    description: 'SimpleJWT token issue & rotation',
  },
  {
    icon: Tag,
    tone: 'bg-blue-50 text-blue-700 border-blue-100',
    badge: 'Catalog',
    title: 'Catalog & Categories',
    description: 'SKU catalog, pricing & reorder thresholds',
  },
  {
    icon: ClipboardCheck,
    tone: 'bg-slate-100 text-navy-800 border-slate-200',
    badge: 'Operations',
    title: 'Order Lifecycle & Receipts',
    description: 'Atomic completion, cancellation & invoices',
  },
  {
    icon: Boxes,
    tone: 'bg-amber-50 text-amber-700 border-amber-100',
    badge: 'Warehouse',
    title: 'Inventory Ledger',
    description: 'Stock-in, stock-out & movement history',
  },
  {
    icon: LineChart,
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    badge: 'Insights',
    title: 'Analytics & Valuation',
    description: 'Revenue, profit, AOV & stock alerts',
  },
];

const CHART_BAR_HEIGHTS = [
  { h: '42%', accent: false },
  { h: '56%', accent: false },
  { h: '48%', accent: false },
  { h: '64%', accent: false },
  { h: '58%', accent: false },
  { h: '72%', accent: false },
  { h: '66%', accent: false },
  { h: '82%', accent: true },
  { h: '76%', accent: true },
  { h: '92%', accent: true },
];

function scrollToSection(sectionId) {
  return (event) => {
    event.preventDefault();
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
}

export function LandingPage() {
  usePageMeta({
    title: '',
    description:
      'RetailQ is a centralized retail management system for inventory tracking, order lifecycle operations, customer directories, official receipt issuance, and financial analytics.',
    isPublic: true,
    canonicalPath: '/',
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 shadow-[0_1px_3px_rgba(15,23,42,0.03)] backdrop-blur-md">
        <div className="mx-auto flex min-h-[4.5rem] max-w-[1160px] items-center justify-between gap-3 px-5">
          <Link to="/" className="group flex min-w-0 items-center gap-3" aria-label="RetailQ Home">
            <img
              src="/retailq-logo.svg"
              alt="RetailQ logo"
              width={40}
              height={40}
              loading="eager"
              className="h-10 w-10 shrink-0 rounded-xl shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5"
            />
            <div className="min-w-0 leading-tight">
              <span className="block truncate font-display text-[17px] font-bold tracking-tight text-navy-950">
                RetailQ
              </span>
              <span className="hidden truncate text-[11px] font-medium text-slate-500 sm:block">
                Retail Management Core
              </span>
            </div>
          </Link>

          <nav aria-label="Primary Navigation" className="flex items-center gap-2 sm:gap-5">
            <a
              href="#capabilities"
              onClick={scrollToSection('capabilities')}
              className="hidden text-sm font-medium text-slate-600 transition hover:text-navy-950 md:inline-block"
            >
              Capabilities
            </a>
            <a
              href="#architecture"
              onClick={scrollToSection('architecture')}
              className="hidden text-sm font-medium text-slate-600 transition hover:text-navy-950 md:inline-block"
            >
              Modules
            </a>
            <Link
              to="/login"
              className="btn-secondary px-3 py-2 text-xs sm:text-[13px]"
            >
              Admin Panel
            </Link>
            <Link to="/login" className="btn-primary group px-3.5 py-2 text-xs sm:text-[13px]">
              <span>Login</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-slate-200 bg-[#F8FAFC] py-12 sm:py-16 lg:py-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(circle at 85% 18%, rgba(23, 59, 108, 0.08), transparent 44%), radial-gradient(circle at 12% 85%, rgba(5, 150, 105, 0.05), transparent 36%), linear-gradient(to right, rgba(226, 232, 240, 0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(226, 232, 240, 0.4) 1px, transparent 1px)',
              backgroundSize: '100% 100%, 100% 100%, 36px 36px, 36px 36px',
              maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.92), rgba(0,0,0,0.25))',
              WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0.92), rgba(0,0,0,0.25))',
            }}
          />

          <div className="relative mx-auto grid max-w-[1160px] grid-cols-1 items-center gap-10 px-5 lg:grid-cols-12 lg:gap-12">
            <div className="animate-page-enter lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-600/20 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>Django REST Framework &bull; PostgreSQL</span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold leading-[1.12] tracking-tight text-navy-950 sm:text-4xl lg:text-[2.85rem]">
                Streamlined Retail Operations, Built for Control.
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                <strong className="font-semibold text-slate-900">RetailQ</strong> is a centralized
                retail management system designed for shop owners and authorized administrative staff
                to coordinate inventory, orders, customer directories, official receipt issuance, and
                financial analytics.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link to="/login" className="btn-primary group px-5 py-3 text-sm">
                  <span>Get Started</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link to="/login" className="btn-secondary px-5 py-3 text-sm">
                  Admin Panel
                </Link>
                <a
                  href="#capabilities"
                  onClick={scrollToSection('capabilities')}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-sm font-semibold text-navy-800 transition hover:text-navy-950"
                >
                  <span>Explore Capabilities</span>
                </a>
              </div>

              <ul
                aria-label="Architecture Highlights"
                className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5 border-t border-slate-200 pt-5 text-xs font-semibold text-slate-600"
              >
                <li className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
                  <span>JWT Token Rotation</span>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Database className="h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
                  <span>ACID Row Locking</span>
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <ReceiptText className="h-4 w-4 shrink-0 text-navy-700" aria-hidden="true" />
                  <span>Locked Price Snapshots</span>
                </li>
              </ul>
            </div>

            {/* Enterprise Retail Dashboard Mockup (Structural Visual Preview Only) */}
            <aside
              aria-label="RetailQ Dashboard Interface Mockup"
              className="lg:col-span-6"
            >
              <div className="overflow-hidden rounded-2xl border border-slate-300/80 bg-white shadow-[0_22px_46px_-12px_rgba(9,26,50,0.16),0_8px_20px_-8px_rgba(15,23,42,0.08)] transition-transform duration-200 hover:-translate-y-0.5">
                {/* Browser / Window Chrome */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-r from-navy-950 to-navy-900 px-4 py-3 text-slate-100">
                  <div className="inline-flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/30" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/30" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/30" />
                  </div>
                  <span className="text-xs font-semibold tracking-tight">
                    RetailQ Service Architecture
                  </span>
                  <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-200">
                    REST API
                  </span>
                </div>

                {/* Inner Sidebar + Workspace Preview */}
                <div className="flex bg-[#F8FAFC]">
                  <div
                    aria-hidden="true"
                    className="hidden w-12 shrink-0 flex-col items-center gap-2.5 bg-navy-950 px-2 py-3.5 text-slate-300/70 sm:flex"
                  >
                    <div className="mb-1 flex h-7 w-7 items-center justify-center rounded-md bg-white/15 text-[11px] font-extrabold text-white">
                      RQ
                    </div>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-500/25 text-white">
                      <LayoutDashboard className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md">
                      <Package className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md">
                      <ShoppingCart className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md">
                      <BarChart3 className="h-3.5 w-3.5" />
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-md">
                      <Users className="h-3.5 w-3.5" />
                    </span>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                      <span className="text-xs text-slate-500">
                        RetailQ Core / <strong className="text-navy-950">Console View</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/20 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                        Staff API
                      </span>
                    </div>

                    {/* Structural Schema Widgets */}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      <div className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Catalog Engine
                        </span>
                        <span className="text-[13px] font-bold text-navy-950">SKU &amp; Pricing</span>
                        <div
                          aria-hidden="true"
                          className="mt-1 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-slate-100"
                        >
                          <span className="w-[68%] rounded-full bg-navy-700" />
                          <span className="w-[20%] rounded-full bg-amber-600" />
                          <span className="w-[12%] rounded-full bg-rose-600" />
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Order State
                        </span>
                        <span className="text-[13px] font-bold text-navy-950">Stock Guard</span>
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                            Pending
                          </span>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                            Completed
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Billing Lock
                        </span>
                        <span className="text-[13px] font-bold text-navy-950">Permanent ID</span>
                        <code className="inline-block self-start rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-navy-800">
                          RQ-YYYY-NNNNNN
                        </code>
                      </div>
                    </div>

                    {/* Normalized CSS Trend Chart Preview */}
                    <div className="rounded-lg border border-slate-200 bg-white p-3">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-navy-950">
                            Analytics Aggregation Preview
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Monthly sales, profit margin &amp; category mix
                          </p>
                        </div>
                        <span className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                          Monthly View
                        </span>
                      </div>

                      <div
                        aria-hidden="true"
                        className="flex h-[4.5rem] items-end gap-1.5 rounded-md border-b border-slate-200 bg-gradient-to-t from-slate-100/90 to-slate-50/40 px-1.5 pb-0.5 pt-2"
                      >
                        {CHART_BAR_HEIGHTS.map((bar, index) => (
                          <span
                            key={index}
                            style={{ height: bar.h }}
                            className={`flex-1 rounded-t ${
                              bar.accent
                                ? 'bg-gradient-to-t from-navy-800 to-blue-600'
                                : 'bg-gradient-to-t from-slate-300 to-slate-400'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Ledger Semantics Rows */}
                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white px-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className="text-xs font-semibold text-slate-600">
                          Complete Order Lifecycle
                        </span>
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10.5px] font-bold text-rose-700">
                          Stock OUT
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 py-2">
                        <span className="text-xs font-semibold text-slate-600">
                          Cancel Completed Order
                        </span>
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700">
                          Stock IN Restore
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-slate-200 pt-2 text-xs text-slate-600">
                      <span>Staff Administration</span>
                      <Link
                        to="/login"
                        className="font-mono font-bold text-navy-800 hover:underline"
                      >
                        Admin Panel &rarr;
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* Core Capabilities Section */}
        <section id="capabilities" className="scroll-mt-20 py-14 sm:py-18 lg:py-20">
          <div className="mx-auto max-w-[1160px] px-5">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-navy-700">
                Core Capabilities
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl">
                Everything Needed to Run Back-Office Retail
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                Engineered with atomic database transactions, price-snapshot preservation, and
                strict administrative access controls.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_CAPABILITIES.map(({ icon: Icon, tone, title, description }) => (
                <article
                  key={title}
                  className="saas-card-interactive group flex h-full flex-col p-6"
                >
                  <div
                    aria-hidden="true"
                    className={`mb-4 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105 ${tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-bold tracking-tight text-navy-950">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Service Architecture Modules & Security Section */}
        <section
          id="architecture"
          className="scroll-mt-20 border-t border-slate-200 bg-white py-14 sm:py-18 lg:py-20"
        >
          <div className="mx-auto max-w-[1160px] px-5">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-widest text-navy-700">
                RetailQ Service Architecture
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-navy-950 sm:text-3xl">
                REST API Architecture Modules
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                Modular Django REST Framework endpoints secured behind administrative permissions and
                JWT authentication.
              </p>
            </div>

            <div className="mb-11 flex flex-wrap justify-center gap-5">
              {SERVICE_MODULES.map(({ icon: Icon, tone, badge, title, description }) => (
                <article
                  key={title}
                  className="group flex w-full flex-col rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-white hover:shadow-card-hover sm:w-[calc(50%-0.625rem)] lg:w-[calc(33.333%-0.85rem)]"
                >
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 group-hover:scale-105 ${tone}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy-800 shadow-[0_1px_1px_rgba(15,23,42,0.03)]">
                      {badge}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold tracking-tight text-navy-950">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{description}</p>
                </article>
              ))}
            </div>

            {/* Administration & Security CTA Banner */}
            <div className="flex flex-col justify-between gap-6 rounded-2xl border border-navy-100 bg-gradient-to-br from-[#F8FAFC] to-blue-50/90 p-7 shadow-card lg:flex-row lg:items-center lg:p-9">
              <div className="max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-widest text-navy-700">
                  Administration &amp; Security
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-navy-950">
                  Protected Staff Operations
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                  RetailQ endpoints are protected with SimpleJWT access and rotating refresh tokens
                  alongside administrative permissions. Sign in via the Admin Panel to manage
                  products, inventory, orders, receipts, and analytics directly.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link to="/login" className="btn-primary group px-5 py-3 text-sm">
                  <span>Staff Login</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                <Link to="/login" className="btn-secondary px-5 py-3 text-sm">
                  Admin Panel
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-[#F8FAFC] py-8">
        <div className="mx-auto flex max-w-[1160px] flex-col items-start justify-between gap-4 px-5 text-xs text-slate-500 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold text-navy-950">RetailQ</span>
            <span className="text-slate-300" aria-hidden="true">
              &bull;
            </span>
            <p>&copy; RetailQ &mdash; Retail Management System</p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a
              href="#capabilities"
              onClick={scrollToSection('capabilities')}
              className="font-medium text-slate-600 transition hover:text-navy-900"
            >
              Capabilities
            </a>
            <a
              href="#architecture"
              onClick={scrollToSection('architecture')}
              className="font-medium text-slate-600 transition hover:text-navy-900"
            >
              API Modules
            </a>
            <Link to="/login" className="font-medium text-slate-600 transition hover:text-navy-900">
              Login
            </Link>
            <Link to="/login" className="font-bold text-navy-800 hover:underline">
              Admin Panel
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
