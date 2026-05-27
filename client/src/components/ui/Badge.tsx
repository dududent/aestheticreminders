interface Props {
  variant?: 'default' | 'red' | 'yellow' | 'green' | 'blue' | 'purple' | 'slate'
  children: React.ReactNode
  size?: 'sm' | 'md'
}

const variants = {
  default: 'bg-slate-100 text-slate-700',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-amber-100 text-amber-700',
  green: 'bg-emerald-100 text-emerald-700',
  blue: 'bg-blue-100 text-blue-700',
  purple: 'bg-purple-100 text-purple-700',
  slate: 'bg-slate-200 text-slate-600',
}

const sizes = {
  sm: 'px-1.5 py-0.5 text-xs',
  md: 'px-2.5 py-0.5 text-xs',
}

export function Badge({ variant = 'default', children, size = 'md' }: Props) {
  return (
    <span className={`inline-flex items-center rounded-full font-medium ${variants[variant]} ${sizes[size]}`}>
      {children}
    </span>
  )
}

export function RecallStatusBadge({ status }: { status: string }) {
  const map: Record<string, { variant: Props['variant']; label: string }> = {
    PENDING: { variant: 'yellow', label: 'Pending' },
    CONTACTED: { variant: 'blue', label: 'Contacted' },
    SCHEDULED: { variant: 'purple', label: 'Scheduled' },
    COMPLETED: { variant: 'green', label: 'Completed' },
    IGNORED: { variant: 'slate', label: 'Ignored' },
    CANCELLED: { variant: 'red', label: 'Cancelled' },
  }
  const { variant, label } = map[status] ?? { variant: 'default', label: status }
  return <Badge variant={variant}>{label}</Badge>
}

export function AppointmentStatusBadge({ status }: { status: string }) {
  const map: Record<string, { variant: Props['variant']; label: string }> = {
    SCHEDULED: { variant: 'blue', label: 'Scheduled' },
    COMPLETED: { variant: 'green', label: 'Completed' },
    CANCELLED: { variant: 'slate', label: 'Cancelled' },
    NO_SHOW: { variant: 'red', label: 'No Show' },
    RESCHEDULED: { variant: 'purple', label: 'Rescheduled' },
  }
  const { variant, label } = map[status] ?? { variant: 'default', label: status }
  return <Badge variant={variant}>{label}</Badge>
}
