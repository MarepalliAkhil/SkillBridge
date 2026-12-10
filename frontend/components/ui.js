import { STATUS_META } from '@/lib/format';

export const inputClass =
  'block w-full rounded-lg border border-neutral-300/80 bg-white/70 px-3 py-2.5 text-sm shadow-sm transition placeholder:text-neutral-400 focus:border-neutral-600 focus:outline-none focus:ring-2 focus:ring-neutral-300 disabled:bg-neutral-100';

const BUTTON_VARIANTS = {
  primary: 'bg-neutral-900 text-white shadow-sm hover:bg-neutral-700 disabled:bg-neutral-400',
  secondary: 'border border-neutral-300/80 bg-white/60 text-neutral-800 backdrop-blur hover:bg-neutral-900/10 disabled:text-neutral-400',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300',
  success: 'bg-green-600 text-white hover:bg-green-700 disabled:bg-green-300',
};

export function Button({ variant = 'primary', loading = false, className = '', children, disabled, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-800 focus-visible:ring-offset-2 active:scale-[0.98] disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />}
      {loading ? 'Please wait...' : children}
    </button>
  );
}

export function Spinner({ label = 'Loading...' }) {
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-neutral-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-neutral-300 border-t-neutral-900" />
      <span className="text-sm">{label}</span>
    </div>
  );
}

export function Alert({ type = 'error', children }) {
  const tones = {
    error: 'bg-red-50 text-red-700 border-red-200',
    success: 'bg-green-50 text-green-700 border-green-200',
    info: 'bg-white/60 text-neutral-800 border-neutral-300',
  };
  return (
    <div role={type === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${tones[type]}`}>
      {children}
    </div>
  );
}

// Shows API validation errors (message + per-field details) in one box.
export function FormError({ error }) {
  if (!error) return null;
  return (
    <Alert>
      <p>{error.message}</p>
      {error.details?.length > 0 && (
        <ul className="mt-1 list-disc pl-5">
          {error.details.map((d, i) => (
            <li key={i}>{d.message}</li>
          ))}
        </ul>
      )}
    </Alert>
  );
}

export function Field({ label, id, hint, children }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-neutral-700">
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
    </div>
  );
}

export function Card({ className = '', children }) {
  return <div className={`glass rounded-xl p-6 ${className}`}>{children}</div>;
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-neutral-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="glass rounded-xl !border-dashed !border-neutral-400/70 px-6 py-12 text-center">
      <p className="font-medium text-neutral-800">{title}</p>
      {message && <p className="mt-1 text-sm text-neutral-500">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

const BADGE_TONES = {
  amber: 'bg-amber-100 text-amber-800',
  teal: 'bg-teal-100 text-teal-800',
  red: 'bg-red-100 text-red-800',
  dark: 'bg-neutral-900/10 text-neutral-800',
  green: 'bg-green-100 text-green-800',
  slate: 'bg-neutral-100 text-neutral-700',
};

export function Badge({ tone = 'slate', children }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_TONES[tone]}`}>{children}</span>;
}

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, tone: 'slate' };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function Stars({ value = 0, count }) {
  const rounded = Math.round(value);
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`Rated ${value} out of 5`}>
      <span className="text-amber-500">{'★'.repeat(rounded)}<span className="text-neutral-300">{'★'.repeat(5 - rounded)}</span></span>
      {count !== undefined && (
        <span className="text-neutral-500">
          {count > 0 ? `${value.toFixed(1)} (${count})` : 'No reviews yet'}
        </span>
      )}
    </span>
  );
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages } = pagination;
  return (
    <nav className="mt-6 flex items-center justify-center gap-3" aria-label="Pagination">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <span className="text-sm text-neutral-600">
        Page {page} of {pages}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </Button>
    </nav>
  );
}

export function SkeletonCard() {
  return (
    <div className="glass animate-pulse rounded-xl p-5" aria-hidden="true">
      <div className="h-5 w-24 rounded-full bg-neutral-200" />
      <div className="mt-4 h-4 w-3/4 rounded bg-neutral-200" />
      <div className="mt-2 h-3 w-full rounded bg-neutral-100" />
      <div className="mt-1.5 h-3 w-2/3 rounded bg-neutral-100" />
      <div className="mt-6 h-3 w-1/3 rounded bg-neutral-200" />
    </div>
  );
}

export function SkeletonGrid({ count = 6, className = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' }) {
  return (
    <div role="status" aria-label="Loading" className={className}>
      {Array.from({ length: count }, (_, i) => <SkeletonCard key={i} />)}
    </div>
  );
}

// Renders loading / error states, then children once data is ready.
export function DataState({ loading, error, onRetry, skeleton, children }) {
  if (loading) return skeleton || <Spinner />;
  if (error) {
    return (
      <div className="space-y-3">
        <Alert>{error}</Alert>
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    );
  }
  return children;
}
