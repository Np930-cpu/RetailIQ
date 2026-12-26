import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  BarChart3,
  Boxes,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  ShoppingCart,
  User,
} from 'lucide-react';
import { Spinner } from '../../components/common/Spinner';
import { useAuth } from '../../hooks/useAuth';
import { usePageMeta } from '../../hooks/usePageMeta';
import { parseApiError } from '../../utils/errorHandler';

const PILLARS = [
  {
    icon: ShoppingCart,
    title: 'Staff Order Lifecycle',
    description: 'Create, update, complete, and cancel orders with transactional stock safety.',
  },
  {
    icon: Boxes,
    title: 'Audited Inventory Control',
    description: 'Monitor reorder alerts and log every stock-in and stock-out movement.',
  },
  {
    icon: BarChart3,
    title: 'Live Financial Analytics',
    description: 'Track revenue, profit margins, monthly trends, and inventory valuation.',
  },
];

export function LoginPage() {
  usePageMeta({
    title: 'Staff Sign In',
    description:
      'Sign in to the RetailQ Retail Management System to manage store products, inventory movements, customer records, orders, and business analytics.',
    isPublic: true,
    canonicalPath: '/login',
  });

  const { isAuthenticated, isInitializing, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isInitializing && isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage('');

    const trimmedUsername = username.trim();
    if (!trimmedUsername || !password) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({ username: trimmedUsername, password });
      toast.success(`Welcome back, ${trimmedUsername}`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const parsed = parseApiError(err, 'Invalid username or password.');
      setErrorMessage(parsed.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#F8FAFC] lg:grid-cols-12">
      {/* Sign-In Main Surface (DOM-first for screen readers & heading hierarchy; right column on desktop) */}
      <main className="flex flex-col justify-center px-4 py-12 sm:px-8 lg:order-2 lg:col-span-7">
        <div className="mx-auto w-full max-w-md animate-page-enter">
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <img
              src="/retailq-logo.svg"
              alt="RetailQ logo"
              width={44}
              height={44}
              loading="eager"
              className="h-11 w-11 rounded-xl shadow-sm"
            />
            <div>
              <p className="font-display text-xl font-bold tracking-tight text-slate-900">
                RetailQ
              </p>
              <p className="text-xs text-slate-500">Operations Console</p>
            </div>
          </div>

          <section aria-labelledby="signin-heading" className="saas-card p-8 sm:p-9">
            <div>
              <h1
                id="signin-heading"
                className="font-display text-2xl font-bold tracking-tight text-slate-900"
              >
                Sign in to RetailQ
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Enter your Django staff or administrator credentials to access store operations.
              </p>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
              >
                {errorMessage}
              </div>
            ) : null}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
              <div>
                <label
                  htmlFor="username"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Username
                </label>
                <div className="relative">
                  <User
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter staff username"
                    disabled={submitting}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 transition focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-500/15"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={submitting}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 transition focus:border-navy-600 focus:outline-none focus:ring-2 focus:ring-navy-500/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-500/40"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full py-2.5 text-sm"
              >
                {submitting ? <Spinner size="sm" className="border-white/40 border-t-white" /> : null}
                {submitting ? 'Signing in...' : 'Sign In to Workspace'}
              </button>
            </form>
          </section>

          <footer className="mt-6 text-center text-xs text-slate-400">
            Protected by JWT Authentication &bull; RetailQ Store Administration
          </footer>
        </div>
      </main>

      {/* Enterprise Brand Showcase (Left column on desktop) */}
      <aside
        aria-label="RetailQ platform overview"
        className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-10 text-white lg:order-1 lg:col-span-5 lg:flex xl:p-14"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />

        <header className="relative flex items-center gap-3">
          <img
            src="/retailq-logo.svg"
            alt="RetailQ logo"
            width={40}
            height={40}
            loading="eager"
            className="h-10 w-10 rounded-xl shadow-sm ring-1 ring-white/15"
          />
          <div>
            <span className="font-display text-lg font-bold tracking-tight">RetailQ</span>
            <p className="text-xs text-navy-200/80">Retail Management System</p>
          </div>
        </header>

        <section aria-label="Platform capabilities" className="relative my-auto py-12">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800/90 px-3 py-1 text-xs font-medium text-sky-300 ring-1 ring-white/10">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Authorized Operations Portal
          </span>
          <p className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Precision control for your daily retail operations.
          </p>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-navy-200/85">
            Unified product catalog, staff order processing, stock ledger tracking, and financial
            analytics powered by Django REST Framework.
          </p>

          <ul className="mt-10 space-y-5">
            {PILLARS.map(({ icon: Icon, title, description }) => (
              <li key={title} className="flex items-start gap-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-800 text-sky-300 ring-1 ring-white/10">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-white">{title}</h2>
                  <p className="mt-0.5 text-xs leading-relaxed text-navy-200/75">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <p className="relative text-xs text-navy-300/75">
          RetailQ Operations Console &bull; Staff &amp; Administrative Access Only
        </p>
      </aside>
    </div>
  );
}
