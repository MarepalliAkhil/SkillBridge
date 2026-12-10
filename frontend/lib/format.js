// Display helpers. Change CURRENCY here to switch the whole app (e.g. 'USD').
const CURRENCY = 'INR';

export function formatPrice(price, unit) {
  const amount = new Intl.NumberFormat('en-IN', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(price);
  const suffix = { hour: ' / hour', project: ' / project', fixed: '' }[unit] ?? '';
  return `${amount}${suffix}`;
}

export function formatDate(value, withTime = false) {
  if (!value) return '';
  return new Date(value).toLocaleString('en-IN', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
  });
}

export const STATUS_META = {
  pending: { label: 'Pending', tone: 'amber' },
  accepted: { label: 'Accepted', tone: 'blue' },
  rejected: { label: 'Rejected', tone: 'red' },
  in_progress: { label: 'In progress', tone: 'indigo' },
  completed: { label: 'Completed', tone: 'green' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
};

// Button text for each status a user can move a request to.
export const ACTION_LABELS = {
  accepted: 'Accept',
  rejected: 'Reject',
  in_progress: 'Start work',
  completed: 'Mark as completed',
  cancelled: 'Cancel request',
};

export const PRICE_UNITS = [
  { value: 'fixed', label: 'Fixed price' },
  { value: 'hour', label: 'Per hour' },
  { value: 'project', label: 'Per project' },
];
