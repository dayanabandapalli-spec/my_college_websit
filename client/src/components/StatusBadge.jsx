const VARIANT_MAP = {
  present: 'success',
  paid: 'success',
  published: 'success',
  graded: 'success',
  active: 'success',
  accepted: 'success',
  completed: 'success',
  clear: 'success',
  enrolled: 'info',
  submitted: 'info',
  under_review: 'info',
  finalized: 'info',
  excused: 'info',
  late: 'warning',
  partial: 'warning',
  pending: 'warning',
  draft: 'neutral',
  waitlisted: 'warning',
  absent: 'danger',
  overdue: 'danger',
  rejected: 'danger',
  closed: 'neutral',
  inactive: 'danger',
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const variant = VARIANT_MAP[key] || 'neutral';
  const text = label || String(status || '—').replace(/_/g, ' ');
  return <span className={`badge badge-${variant}`}>{text}</span>;
}
