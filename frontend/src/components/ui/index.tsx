import React from 'react';
import { Loader2 } from 'lucide-react';

// ─── Spinner ──────────────────────────────────────────────────────────────
export const Spinner: React.FC<{ size?: number; className?: string }> = ({ size = 20, className = '' }) => (
  <Loader2 size={size} className={`animate-spin text-primary ${className}`} />
);

// ─── Loading State ────────────────────────────────────────────────────────
export const LoadingState: React.FC<{ text?: string }> = ({ text = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-16 gap-3">
    <Spinner size={32} />
    <p className="text-sm text-text-muted">{text}</p>
  </div>
);

// ─── Empty State ──────────────────────────────────────────────────────────
interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}
export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => (
  <div className="empty-state">
    {icon && (
      <div className="w-16 h-16 rounded-2xl bg-bg-muted flex items-center justify-center mb-4 text-text-muted">
        {icon}
      </div>
    )}
    <h3 className="text-base font-semibold text-text-primary mb-1">{title}</h3>
    {description && <p className="text-sm text-text-muted max-w-sm">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

// ─── Skeleton ─────────────────────────────────────────────────────────────
export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton ${className}`} />
);

export const SkeletonCard: React.FC = () => (
  <div className="card p-5 space-y-3">
    <div className="flex items-center gap-3">
      <Skeleton className="w-10 h-10 rounded-lg" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
    <Skeleton className="h-3 w-full" />
    <Skeleton className="h-3 w-4/5" />
  </div>
);

// ─── Card ─────────────────────────────────────────────────────────────────
interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: string;
  hover?: boolean;
}
export const Card: React.FC<CardProps> = ({ children, className = '', padding = 'p-5', hover = false }) => (
  <div className={`${hover ? 'card-hover' : 'card'} ${padding} ${className}`}>{children}</div>
);

// ─── Stat Card ────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon?: React.ReactNode;
  iconBg?: string;
  trend?: { value: number; label: string };
  className?: string;
}
export const StatCard: React.FC<StatCardProps> = ({ label, value, sub, icon, iconBg = 'bg-primary-50', trend, className = '' }) => (
  <div className={`stat-card ${className}`}>
    <div className="flex items-start justify-between">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value mt-1">{value}</div>
        {sub && <div className="text-xs text-text-muted mt-1">{sub}</div>}
      </div>
      {icon && (
        <div className={`w-11 h-11 rounded-xl ${iconBg} flex items-center justify-center`}>
          {icon}
        </div>
      )}
    </div>
    {trend && (
      <div className={`flex items-center gap-1 text-xs font-medium mt-1 ${trend.value >= 0 ? 'text-success-600' : 'text-danger-600'}`}>
        <span>{trend.value >= 0 ? '↑' : '↓'} {Math.abs(trend.value)}%</span>
        <span className="text-text-muted font-normal">{trend.label}</span>
      </div>
    )}
  </div>
);

// ─── Section Header ───────────────────────────────────────────────────────
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}
export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between mb-4">
    <div>
      <h2 className="section-title">{title}</h2>
      {subtitle && <p className="section-subtitle">{subtitle}</p>}
    </div>
    {action && <div>{action}</div>}
  </div>
);

// ─── Badge ────────────────────────────────────────────────────────────────
type BadgeVariant = 'blue' | 'green' | 'yellow' | 'red' | 'gray';
interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  dot?: boolean;
}
export const Badge: React.FC<BadgeProps> = ({ children, variant = 'gray', dot = false }) => (
  <span className={`badge badge-${variant}`}>
    {dot && <span className={`w-1.5 h-1.5 rounded-full ${
      variant === 'green' ? 'bg-success' :
      variant === 'red' ? 'bg-danger' :
      variant === 'yellow' ? 'bg-warning' :
      variant === 'blue' ? 'bg-primary' : 'bg-text-muted'
    }`} />}
    {children}
  </span>
);

// ─── Risk Badge ───────────────────────────────────────────────────────────
export const RiskBadge: React.FC<{ level: string }> = ({ level }) => {
  const map: Record<string, { className: string; label: string }> = {
    LOW: { className: 'badge bg-success-50 text-success-700', label: 'Low Risk' },
    MODERATE: { className: 'badge bg-sky-50 text-sky-700', label: 'Moderate Risk' },
    HIGH: { className: 'badge bg-warning-50 text-warning-700', label: 'High Risk' },
    CRITICAL: { className: 'badge bg-danger-50 text-danger-700', label: 'Critical Risk' },
  };
  const config = map[level] || map.LOW;
  return <span className={config.className}>{config.label}</span>;
};

// ─── Dementia Class Badge ─────────────────────────────────────────────────
export const DementiaBadge: React.FC<{ cls: string }> = ({ cls }) => {
  const map: Record<string, string> = {
    NonDemented: 'badge bg-success-50 text-success-700',
    VeryMildDemented: 'badge bg-sky-50 text-sky-700',
    MildDemented: 'badge bg-warning-50 text-warning-700',
    ModerateDemented: 'badge bg-danger-50 text-danger-700',
  };
  const labels: Record<string, string> = {
    NonDemented: 'Non-Demented',
    VeryMildDemented: 'Very Mild',
    MildDemented: 'Mild',
    ModerateDemented: 'Moderate',
  };
  return <span className={map[cls] || 'badge badge-gray'}>{labels[cls] || cls}</span>;
};

// ─── Divider ──────────────────────────────────────────────────────────────
export const Divider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`border-t border-border ${className}`} />
);

// ─── Page Header ──────────────────────────────────────────────────────────
interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  back?: boolean;
}
export const PageHeader: React.FC<PageHeaderProps> = ({ title, subtitle, action, back }) => {
  const navigate = back ? (() => window.history.back()) : undefined;
  return (
    <div className="flex items-start justify-between mb-6">
      <div className="flex items-start gap-3">
        {back && (
          <button onClick={navigate} className="btn-icon mt-1">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
              <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
            </svg>
          </button>
        )}
        <div>
          <h1 className="text-2xl font-bold text-text-primary">{title}</h1>
          {subtitle && <p className="text-sm text-text-muted mt-1">{subtitle}</p>}
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
};

// ─── Modal ────────────────────────────────────────────────────────────────
interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  width?: string;
}
export const Modal: React.FC<ModalProps> = ({ open, onClose, title, children, width = 'max-w-lg' }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-bg-surface rounded-2xl shadow-xl border border-border w-full ${width} max-h-[90vh] overflow-y-auto animate-in`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="text-base font-semibold text-text-primary">{title}</h3>
          <button onClick={onClose} className="btn-icon !w-7 !h-7">
            <X size={16} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

import { X } from 'lucide-react';

// ─── Input ────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
}
export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, className = '', ...props }, ref) => (
    <div className="space-y-1.5">
      {label && <label className="label">{label}</label>}
      <div className="relative">
        {leftIcon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">{leftIcon}</div>
        )}
        <input
          ref={ref}
          className={`input ${leftIcon ? 'pl-10' : ''} ${error ? 'border-danger focus:ring-danger' : ''} ${className}`}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-danger-600">{error}</p>}
      {hint && !error && <p className="text-xs text-text-muted">{hint}</p>}
    </div>
  )
);
Input.displayName = 'Input';

// ─── Select ───────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}
export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className = '', ...props }, ref) => (
    <div className="space-y-1.5">
      {label && <label className="label">{label}</label>}
      <select ref={ref} className={`input ${error ? 'border-danger' : ''} ${className}`} {...props}>
        <option value="">Select...</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      {error && <p className="text-xs text-danger-600">{error}</p>}
    </div>
  )
);
Select.displayName = 'Select';

// ─── Progress Bar ─────────────────────────────────────────────────────────
interface ProgressBarProps {
  value: number;
  max?: number;
  color?: string;
  label?: string;
  showValue?: boolean;
  size?: 'sm' | 'md';
}
export const ProgressBar: React.FC<ProgressBarProps> = ({
  value, max = 100, color = 'bg-primary', label, showValue = false, size = 'md'
}) => {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div>
      {(label || showValue) && (
        <div className="flex items-center justify-between mb-1.5">
          {label && <span className="text-xs text-text-muted">{label}</span>}
          {showValue && <span className="text-xs font-medium text-text-secondary">{Math.round(pct)}%</span>}
        </div>
      )}
      <div className={`w-full bg-bg-subtle rounded-full overflow-hidden ${size === 'sm' ? 'h-1.5' : 'h-2.5'}`}>
        <div
          className={`${color} h-full prob-bar rounded-full`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};

// ─── Tabs ─────────────────────────────────────────────────────────────────
interface Tab {
  id: string;
  label: string;
  icon?: React.ReactNode;
}
interface TabsProps {
  tabs: Tab[];
  active: string;
  onChange: (id: string) => void;
}
export const Tabs: React.FC<TabsProps> = ({ tabs, active, onChange }) => (
  <div className="flex gap-1 p-1 bg-bg-muted rounded-xl border border-border">
    {tabs.map((tab) => (
      <button
        key={tab.id}
        onClick={() => onChange(tab.id)}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150
          ${active === tab.id
            ? 'bg-bg-surface text-text-primary shadow-sm'
            : 'text-text-muted hover:text-text-secondary'
          }`}
      >
        {tab.icon}
        {tab.label}
      </button>
    ))}
  </div>
);
