import React from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Award,
  AlertTriangle,
  Sparkles,
  BookOpen,
  PauseCircle,
  Archive,
  ShieldAlert,
  Eye,
} from 'lucide-react';

export function Avatar({ name = 'User', src = '', size = 40 }) {
  const initials = String(name || 'U')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.38)) }}
      aria-hidden={src ? undefined : 'true'}
    >
      {src ? <img src={src} alt={name} /> : initials}
    </span>
  );
}

const STATUS_META = {
  // Exchange statuses
  pending: { label: 'Pending', cls: 'badge-amber', Icon: Clock },
  accepted: { label: 'Accepted', cls: 'badge-teal', Icon: CheckCircle2 },
  declined: { label: 'Declined', cls: 'badge-rose', Icon: XCircle },
  cancelled: { label: 'Cancelled', cls: 'badge-slate', Icon: Ban },
  completed: { label: 'Completed', cls: 'badge-primary', Icon: Award },
  disputed: { label: 'Flagged for Review', cls: 'badge-rose', Icon: AlertTriangle },
  // Project statuses
  planning: { label: 'Planning', cls: 'badge-slate', Icon: Sparkles },
  active: { label: 'Active', cls: 'badge-teal', Icon: CheckCircle2 },
  paused: { label: 'Paused', cls: 'badge-amber', Icon: PauseCircle },
  archived: { label: 'Archived', cls: 'badge-slate', Icon: Archive },
  // Report statuses
  open: { label: 'Open', cls: 'badge-amber', Icon: AlertTriangle },
  in_review: { label: 'In Review', cls: 'badge-primary', Icon: Eye },
  resolved: { label: 'Resolved', cls: 'badge-teal', Icon: CheckCircle2 },
  dismissed: { label: 'Dismissed', cls: 'badge-slate', Icon: XCircle },
  // User statuses
  suspended: { label: 'Suspended', cls: 'badge-rose', Icon: ShieldAlert },
  deactivated: { label: 'Deactivated', cls: 'badge-slate', Icon: Ban },
  // Skill levels
  beginner: { label: 'Beginner', cls: 'badge-slate', Icon: BookOpen },
  intermediate: { label: 'Intermediate', cls: 'badge-primary', Icon: BookOpen },
  advanced: { label: 'Advanced', cls: 'badge-teal', Icon: Award },
  // Skill kinds
  teach: { label: 'Teach Offer', cls: 'badge-teal', Icon: Sparkles },
  learn: { label: 'Learning Goal', cls: 'badge-primary', Icon: BookOpen },
};

// SRS 5.2: Always communicate status with icon + text label, never color alone
export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: String(status || 'Unknown'), cls: 'badge-slate', Icon: Clock };
  const Icon = meta.Icon;
  return (
    <span className={`badge ${meta.cls}`}>
      <Icon size={12} aria-hidden="true" />
      {meta.label}
    </span>
  );
}

export function Spinner({ label = 'Loading...' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        padding: '40px 16px',
      }}
      role="status"
      aria-live="polite"
    >
      <div className="spinner" aria-hidden="true" />
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-state-icon" aria-hidden="true">{icon}</div>}
      <h3>{title}</h3>
      {description && <p className="text-sm text-muted mt-2" style={{ maxWidth: 420, margin: '8px auto 0' }}>{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({ isOpen, onClose, title, children, footer }) {
  if (!isOpen) return null;
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-dialog">
        <div className="modal-header">
          <h3 id="modal-title">{title}</h3>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ✕
          </button>
        </div>
        <div>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </>
      }
    >
      <p>{message}</p>
    </Modal>
  );
}
