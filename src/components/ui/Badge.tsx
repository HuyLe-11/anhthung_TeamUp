import type { TaskStatus } from '@/types';
import { TASK_STATUS_LABELS, TASK_STATUS_COLORS } from '@/types';

interface BadgeProps {
  status: TaskStatus;
  size?: 'sm' | 'md';
}

export default function Badge({ status, size = 'md' }: BadgeProps) {
  const sizeClasses = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-medium ${sizeClasses}`}>
      <span className={`w-2 h-2 rounded-full ${TASK_STATUS_COLORS[status]}`} />
      <span className="text-text-secondary">{TASK_STATUS_LABELS[status]}</span>
    </span>
  );
}
