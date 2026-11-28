import React from 'react';
import { motion } from 'motion/react';
import {
  CalendarDays,
  CheckSquare,
  CreditCard,
  Home,
  MessageCircle,
  NotebookPen,
} from 'lucide-react';
import { CircleType } from '../types/family';

export type NavTab = 'home' | 'schedule' | 'lists' | 'chat' | 'finance';

interface BottomNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  openListsCount: number;
  unreadChatCount: number;
  circleType?: CircleType;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  openListsCount,
  unreadChatCount,
  circleType = 'family',
}) => {
  const isSolo = circleType === 'solo';

  const items: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'schedule', label: 'Schedule', icon: CalendarDays },
    { id: 'lists', label: 'Lists', icon: CheckSquare },
    { id: 'chat', label: isSolo ? 'Notes' : 'Chat', icon: isSolo ? NotebookPen : MessageCircle },
    { id: 'finance', label: 'Finance', icon: CreditCard },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-[max(0.625rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-[406px] z-40 liquid-glass-pill"
    >
      <div className="grid grid-cols-5 items-center h-[60px] px-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          const badgeCount =
            item.id === 'lists'
              ? openListsCount
              : item.id === 'chat' && !isSolo
                ? unreadChatCount
                : 0;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-full tap-feedback cursor-pointer ${
                isActive
                  ? 'text-[#0066CC] dark:text-[#0A84FF]'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-active-pill"
                  transition={{ type: 'spring', bounce: 0.16, duration: 0.34 }}
                  className="absolute inset-y-1 inset-x-0.5 liquid-glass-active rounded-full"
                />
              )}
              <div className="relative z-10 flex items-center justify-center w-10 h-6">
                <Icon
                  className="w-[19px] h-[19px]"
                  strokeWidth={isActive ? 2.2 : 1.75}
                />
                {badgeCount > 0 && (
                  <span className="absolute -top-1 -right-1 z-20 min-w-[16px] h-4 px-1 squircle-mini bg-[#0066CC] dark:bg-[#0071E3] text-white text-[11px] font-mono font-semibold flex items-center justify-center">
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </span>
                )}
              </div>
              <span
                className={`relative z-10 text-[11px] leading-none whitespace-nowrap ${
                  isActive ? 'font-semibold' : 'font-medium'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
