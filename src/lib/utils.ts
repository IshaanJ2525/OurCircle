import { AvatarColor } from '../types/family';

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate || isoDate.length !== 10) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function daysUntilOccurrence(isoDate: string, recurringYearly: boolean): number {
  if (!isoDate || isoDate.length !== 10) return 9999;
  const [y, m, d] = isoDate.split('-').map(Number);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (!recurringYearly) {
    const target = new Date(y, m - 1, d);
    return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  }

  let next = new Date(today.getFullYear(), m - 1, d);
  if (next.getTime() < today.getTime()) {
    next = new Date(today.getFullYear() + 1, m - 1, d);
  }
  return Math.round((next.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatRelativeDayLabel(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1 && days <= 30) return `In ${days} days`;
  if (days < 0) return `${Math.abs(days)}d ago`;
  return `In ${days}d`;
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'CIR';
  for (let i = 0; i < 5; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function avatarClasses(color: AvatarColor): {
  bg: string;
  text: string;
  ring: string;
} {
  switch (color) {
    case 'teal':
      return {
        bg: 'bg-teal-100 dark:bg-teal-950/70',
        text: 'text-teal-800 dark:text-teal-200',
        ring: 'ring-teal-200 dark:ring-teal-800',
      };
    case 'sky':
      return {
        bg: 'bg-sky-100 dark:bg-sky-950/70',
        text: 'text-sky-800 dark:text-sky-200',
        ring: 'ring-sky-200 dark:ring-sky-800',
      };
    case 'indigo':
      return {
        bg: 'bg-indigo-100 dark:bg-indigo-950/70',
        text: 'text-indigo-800 dark:text-indigo-200',
        ring: 'ring-indigo-200 dark:ring-indigo-800',
      };
    case 'slate':
      return {
        bg: 'bg-slate-200 dark:bg-zinc-800',
        text: 'text-slate-800 dark:text-zinc-200',
        ring: 'ring-slate-300 dark:ring-zinc-700',
      };
    case 'cyan':
    default:
      return {
        bg: 'bg-blue-100 dark:bg-blue-950/70',
        text: 'text-blue-800 dark:text-blue-200',
        ring: 'ring-blue-200 dark:ring-blue-800',
      };
  }
}

export function triggerBrowserNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try {
      new Notification(title, { body });
    } catch {
      // Ignore environments restricting Notification constructor
    }
  }
}
