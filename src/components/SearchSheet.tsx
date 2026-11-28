import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  CheckSquare,
  CreditCard,
  MessageCircle,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  ChatMessage,
  CircleType,
  CreditCard as CardModel,
  FamilyEvent,
  FamilyTask,
  GroceryItem,
} from '../types/family';
import { getCircleConfig } from '../lib/circleConfig';
import { NavTab } from './BottomNav';

interface SearchSheetProps {
  open: boolean;
  onClose: () => void;
  circleType?: CircleType;
  events: FamilyEvent[];
  groceries: GroceryItem[];
  tasks: FamilyTask[];
  cards: CardModel[];
  messages: ChatMessage[];
  onNavigate: (tab: NavTab) => void;
}

export const SearchSheet: React.FC<SearchSheetProps> = ({
  open,
  onClose,
  circleType = 'family',
  events,
  groceries,
  tasks,
  cards,
  messages,
  onNavigate,
}) => {
  const [queryText, setQueryText] = useState('');
  const cfg = getCircleConfig(circleType);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const list: { id: string; title: string; subtitle: string; tab: NavTab; kind: string }[] = [];

    events.forEach((e) => {
      if (!q || e.title.toLowerCase().includes(q) || e.location.toLowerCase().includes(q)) {
        list.push({
          id: `ev-${e.id}`,
          title: e.title,
          subtitle: `${e.category} · ${e.date}`,
          tab: 'schedule',
          kind: 'schedule',
        });
      }
    });

    groceries.forEach((g) => {
      if (!q || g.name.toLowerCase().includes(q)) {
        list.push({
          id: `gr-${g.id}`,
          title: g.name,
          subtitle: `${g.category}${g.quantity ? ` · ${g.quantity}` : ''}`,
          tab: 'lists',
          kind: 'grocery',
        });
      }
    });

    tasks.forEach((t) => {
      if (!q || t.title.toLowerCase().includes(q) || t.assigneeName.toLowerCase().includes(q)) {
        list.push({
          id: `tk-${t.id}`,
          title: t.title,
          subtitle: cfg.isSolo ? 'Task' : `${cfg.taskSingular} · ${t.assigneeName}`,
          tab: 'lists',
          kind: 'task',
        });
      }
    });

    cards.forEach((c) => {
      if (!q || c.nickname.toLowerCase().includes(q) || c.issuer.toLowerCase().includes(q)) {
        list.push({
          id: `cd-${c.id}`,
          title: `${c.nickname} ····${c.last4}`,
          subtitle: c.useStatus === 'use_now' ? 'Use Now' : 'Do Not Use',
          tab: 'finance',
          kind: 'card',
        });
      }
    });

    messages.slice(-15).forEach((m) => {
      if (q && m.text.toLowerCase().includes(q)) {
        list.push({
          id: `ms-${m.id}`,
          title: m.text,
          subtitle: `Chat · ${m.senderName}`,
          tab: 'chat',
          kind: 'chat',
        });
      }
    });

    return list.slice(0, 14);
  }, [queryText, events, groceries, tasks, cards, messages]);

  const iconFor = (kind: string) => {
    switch (kind) {
      case 'schedule':
        return <CalendarDays className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />;
      case 'grocery':
        return <ShoppingBag className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />;
      case 'task':
        return <CheckSquare className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />;
      case 'card':
        return <CreditCard className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />;
      default:
        return <MessageCircle className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-xs flex items-start justify-center pt-16 px-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
            className="w-full max-w-[398px] liquid-glass squircle-card overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#E6E6E4]/70 dark:border-[#2C2C30] flex items-center gap-2.5">
              <Search className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D] shrink-0" />
              <input
                type="text"
                autoFocus
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder={cfg.searchPlaceholder}
                className="flex-1 bg-transparent text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#98989D] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="min-h-[34px] min-w-[34px] squircle-icon hover:bg-black/5 dark:hover:bg-white/10 text-[#6E6E73] dark:text-[#98989D] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-[55dvh] overflow-y-auto divide-y divide-[#E6E6E4]/60 dark:divide-[#2C2C30]">
              {results.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#6E6E73] dark:text-[#98989D]">
                  {cfg.emptySearchText}
                </p>
              ) : (
                results.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      onNavigate(r.tab);
                      onClose();
                    }}
                    className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <div className="w-8 h-8 squircle-icon liquid-glass-subtle flex items-center justify-center shrink-0">
                      {iconFor(r.kind)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                        {r.title}
                      </p>
                      <p className="text-xs text-[#6E6E73] dark:text-[#98989D] capitalize truncate">
                        {r.subtitle}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
