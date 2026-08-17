import { statusColors, statusLabel } from "../lib/format";

export function StatCard({ label, value, sub, accent = "ink" }) {
  const accentMap = {
    ink: "text-ink",
    emerald: "text-emerald",
    amber: "text-amber",
    rust: "text-rust",
  };
  return (
    <div className="ledger-card px-6 py-5">
      <p className="text-xs uppercase tracking-wide text-ink-soft mb-2">{label}</p>
      <p className={`font-mono text-2xl font-semibold ${accentMap[accent]}`}>{value}</p>
      {sub && <p className="text-xs text-ink-soft mt-1.5">{sub}</p>}
    </div>
  );
}

export function StatusPill({ status }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${statusColors(status)}`}>
      {statusLabel(status)}
    </span>
  );
}

export function Alert({ type = "error", children, onClose }) {
  const styles = {
    error: "bg-rust-soft border-rust/30 text-rust",
    success: "bg-emerald-soft border-emerald/30 text-emerald",
    info: "bg-amber-soft border-amber/30 text-amber",
  };
  return (
    <div className={`rounded-md border px-4 py-3 text-sm flex items-start justify-between gap-3 ${styles[type]}`}>
      <span>{children}</span>
      {onClose && (
        <button onClick={onClose} className="opacity-60 hover:opacity-100 shrink-0">
          &times;
        </button>
      )}
    </div>
  );
}

export function Button({ children, variant = "primary", className = "", ...props }) {
  const variants = {
    primary: "bg-emerald text-white hover:bg-emerald/90 disabled:opacity-50",
    secondary: "bg-white border border-line text-ink hover:bg-paper-dim disabled:opacity-50",
    danger: "bg-rust text-white hover:bg-rust/90 disabled:opacity-50",
    ghost: "text-ink-soft hover:text-ink hover:bg-paper-dim",
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-medium transition-colors disabled:cursor-not-allowed ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Spinner({ size = 16, className = "" }) {
  return (
    <svg
      className={`animate-spin ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="ledger-card flex flex-col items-center justify-center text-center py-16 px-6">
      {Icon && (
        <div className="w-12 h-12 rounded-full bg-paper-dim flex items-center justify-center mb-4">
          <Icon size={22} className="text-ink-soft" />
        </div>
      )}
      <p className="font-display text-lg text-ink mb-1.5">{title}</p>
      {description && <p className="text-sm text-ink-soft max-w-sm mb-5">{description}</p>}
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, children, width = "max-w-lg" }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div className="absolute inset-0 bg-navy/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`relative w-full ${width} bg-white rounded-xl border border-line shadow-xl max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-line">
          <h3 className="font-display text-lg text-ink">{title}</h3>
          <button onClick={onClose} className="text-ink-soft hover:text-ink text-xl leading-none">
            &times;
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
