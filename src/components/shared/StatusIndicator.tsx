import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  PackageCheck,
  ShieldAlert,
  Truck,
  XCircle,
} from 'lucide-react';
import { cn } from '@/src/utils/cn';

type StatusTone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

const STATUS_MAP: Record<string, { label: string; tone: StatusTone }> = {
  // Order statuses
  pending: { label: 'Pending', tone: 'warning' },
  accepted: { label: 'Accepted', tone: 'info' },
  preparing: { label: 'Preparing', tone: 'info' },
  ready_for_pickup: { label: 'Ready for Pickup', tone: 'info' },
  assigned_to_driver: { label: 'Assigned to Driver', tone: 'info' },
  picked_up: { label: 'Picked Up', tone: 'info' },
  delivered: { label: 'Delivered', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
  failed_delivery: { label: 'Failed Delivery', tone: 'danger' },

  // Payment & Payout & Refund statuses
  paid: { label: 'Paid', tone: 'success' },
  completed: { label: 'Completed', tone: 'success' },
  processed: { label: 'Processed', tone: 'success' },
  approved: { label: 'Approved', tone: 'success' },
  processing: { label: 'Processing', tone: 'info' },
  failed: { label: 'Failed', tone: 'danger' },
  refunded: { label: 'Refunded', tone: 'neutral' },
  partially_refunded: { label: 'Partially Refunded', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },

  // Entity statuses
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  pending_approval: { label: 'Pending Approval', tone: 'warning' },
  suspended: { label: 'Suspended', tone: 'danger' },
  blocked: { label: 'Blocked', tone: 'danger' },
  verified: { label: 'Verified', tone: 'success' },
  expired: { label: 'Expired', tone: 'danger' },

  // Driver availability
  available: { label: 'Available', tone: 'success' },
  busy: { label: 'On Delivery', tone: 'info' },
  offline: { label: 'Offline', tone: 'neutral' },

  // Support / Moderation
  open: { label: 'Open', tone: 'warning' },
  in_progress: { label: 'In Progress', tone: 'info' },
  resolved: { label: 'Resolved', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
  published: { label: 'Published', tone: 'success' },
  flagged: { label: 'Flagged', tone: 'warning' },
  hidden: { label: 'Hidden', tone: 'neutral' },

  // Severity
  low: { label: 'Low', tone: 'neutral' },
  medium: { label: 'Medium', tone: 'warning' },
  high: { label: 'High', tone: 'danger' },
  critical: { label: 'Critical', tone: 'danger' },

  // Broadcast
  sent: { label: 'Sent', tone: 'success' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  draft: { label: 'Draft', tone: 'neutral' },
};

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'text-[#20C997]',
  warning: 'text-[#B45309]',
  danger: 'text-[#DC2626]',
  info: 'text-[#6957F5]',
  neutral: 'text-[#8989A5]',
};

function renderToneIcon(status: string, tone: StatusTone) {
  const iconCls = 'h-3.5 w-3.5 shrink-0';
  if (status === 'picked_up' || status === 'assigned_to_driver' || status === 'busy') {
    return <Truck className={iconCls} aria-hidden="true" />;
  }
  if (status === 'ready_for_pickup') {
    return <PackageCheck className={iconCls} aria-hidden="true" />;
  }
  if (status === 'blocked' || status === 'suspended') {
    return <Ban className={iconCls} aria-hidden="true" />;
  }
  switch (tone) {
    case 'success':
      return <CheckCircle2 className={iconCls} aria-hidden="true" />;
    case 'warning':
      return <Clock className={iconCls} aria-hidden="true" />;
    case 'danger':
      return status === 'critical' ? (
        <ShieldAlert className={iconCls} aria-hidden="true" />
      ) : (
        <XCircle className={iconCls} aria-hidden="true" />
      );
    case 'info':
      return <AlertCircle className={iconCls} aria-hidden="true" />;
    default:
      return <Clock className={iconCls} aria-hidden="true" />;
  }
}

interface StatusIndicatorProps {
  status: string;
  showIcon?: boolean;
  className?: string;
}

/**
 * Unboxed semantic status label paired with an accessible icon (zero-pill discipline).
 */
export function StatusIndicator({ status, showIcon = true, className }: StatusIndicatorProps) {
  const entry = STATUS_MAP[status] ?? {
    label: status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
    tone: 'neutral' as StatusTone,
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[entry.tone],
        className
      )}
    >
      {showIcon && renderToneIcon(status, entry.tone)}
      <span>{entry.label}</span>
    </span>
  );
}
