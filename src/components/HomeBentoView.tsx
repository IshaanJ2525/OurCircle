import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUp,
  ArrowUpRight,
  BellRing,
  CalendarHeart,
  Check,
  Clock,
  CreditCard as CardIcon,
  KeyRound,
  MapPin,
  Plus,
  Send,
  ShoppingBag,
  Users,
  Utensils,
} from 'lucide-react';
import {
  CircleType,
  CreditCard,
  FamilyEvent,
  FamilyMember,
  FamilyTask,
  GroceryItem,
  MealPlan,
} from '../types/family';
import { getCircleConfig } from '../lib/circleConfig';
import {
  addGroceryItem,
  nudgeFamilyTask,
  sendChatMessage,
  toggleFamilyTask,
  toggleGroceryItem,
  updateMemberWhereabouts,
} from '../lib/familyService';
import {
  avatarClasses,
  daysUntilOccurrence,
  formatCurrency,
  formatRelativeDayLabel,
  formatShortDate,
  getInitials,
  todayISO,
} from '../lib/utils';
import { NavTab } from './BottomNav';

interface HomeBentoViewProps {
  familyId: string;
  circleType?: CircleType;
  circlesCount: number;
  currentMember: FamilyMember | undefined;
  members: FamilyMember[];
  events: FamilyEvent[];
  meals: MealPlan[];
  groceries: GroceryItem[];
  tasks: FamilyTask[];
  cards: CreditCard[];
  onNavigate: (tab: NavTab) => void;
  onOpenCreateCircle: (mode: 'create' | 'join') => void;
  onNudgeToast: (msg: string) => void;
}

function getGreeting(): string {
  const hr = new Date().getHours();
  if (hr < 12) return 'Good morning';
  if (hr < 17) return 'Good afternoon';
  return 'Good evening';
}

export const HomeBentoView: React.FC<HomeBentoViewProps> = ({
  familyId,
  circleType,
  circlesCount,
  currentMember,
  members,
  events,
  meals,
  groceries,
  tasks,
  cards,
  onNavigate,
  onOpenCreateCircle,
  onNudgeToast,
}) => {
  const cfg = getCircleConfig(circleType);
  const [editingStatus, setEditingStatus] = useState(false);
  const [whereaboutsInput, setWhereaboutsInput] = useState(
    currentMember?.whereabouts || cfg.whereaboutsPresets[0] || 'At Home'
  );
  const [etaInput, setEtaInput] = useState(currentMember?.etaText || '');
  const [alsoShareChat, setAlsoShareChat] = useState(!cfg.isSolo);
  const [savingStatus, setSavingStatus] = useState(false);

  const [quickPrompt, setQuickPrompt] = useState('');
  const [sendingQuick, setSendingQuick] = useState(false);

  const today = todayISO();

  const todaysMeals = useMemo(() => meals.filter((m) => m.date === today), [meals, today]);

  const upcomingMilestones = useMemo(() => {
    const items: {
      id: string;
      title: string;
      kind: string;
      date: string;
      time: string;
      days: number;
    }[] = [];

    events.forEach((ev) => {
      const days = daysUntilOccurrence(ev.date, ev.recurringYearly);
      if (days >= 0) {
        const kindLabel =
          ev.category === 'birthday'
            ? 'Birthday'
            : ev.category === 'anniversary'
              ? 'Anniversary'
              : ev.category === 'outing'
                ? 'Outing'
                : 'Event';
        items.push({
          id: ev.id,
          title: ev.title,
          kind: kindLabel,
          date: ev.date,
          time: ev.time,
          days,
        });
      }
    });

    members.forEach((m) => {
      if (m.birthday) {
        const days = daysUntilOccurrence(m.birthday, true);
        if (days >= 0) {
          items.push({
            id: `bday-${m.id}`,
            title: `${m.displayName}'s Birthday`,
            kind: 'Birthday',
            date: m.birthday,
            time: '',
            days,
          });
        }
      }
    });

    return items.sort((a, b) => a.days - b.days).slice(0, 4);
  }, [events, members]);

  const openGroceries = useMemo(() => groceries.filter((g) => !g.checked), [groceries]);
  const openTasks = useMemo(() => tasks.filter((t) => !t.completed), [tasks]);

  const financeSummary = useMemo(() => {
    const totalLimit = cards.reduce((sum, c) => sum + c.creditLimit, 0);
    const totalBalance = cards.reduce((sum, c) => sum + c.currentBalance, 0);
    const totalAvailable = Math.max(0, totalLimit - totalBalance);
    const usableCards = cards.filter((c) => c.useStatus === 'use_now');
    const nextDueCard = [...cards]
      .filter((c) => c.dueAmount > 0)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];

    return { totalAvailable, totalLimit, usableCards, nextDueCard };
  }, [cards]);

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember) return;
    setSavingStatus(true);
    try {
      await updateMemberWhereabouts({
        familyId,
        memberId: currentMember.id,
        whereabouts: whereaboutsInput || cfg.whereaboutsPresets[0] || 'At Home',
        etaText: etaInput,
      });
      if (alsoShareChat) {
        const msg = etaInput.trim()
          ? `${currentMember.displayName} is ${whereaboutsInput || 'At Home'} · ETA: ${etaInput.trim()}`
          : `${currentMember.displayName} updated status: ${whereaboutsInput || 'At Home'}`;
        await sendChatMessage({
          familyId,
          text: msg,
          messageType: 'arrival',
          senderId: currentMember.uid,
          senderName: currentMember.displayName,
          senderColor: currentMember.avatarColor,
        });
      }
      setEditingStatus(false);
    } finally {
      setSavingStatus(false);
    }
  };

  const handleNudge = async (task: FamilyTask) => {
    if (!currentMember) return;
    await nudgeFamilyTask({
      familyId,
      taskId: task.id,
      nudgerName: currentMember.displayName,
    });
    onNudgeToast(
      cfg.isSolo
        ? `Reminder triggered for "${task.title}"`
        : `Reminder sent for "${task.title}"`
    );
  };

  const handleQuickPromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = quickPrompt.trim();
    if (!raw || !currentMember) return;
    setSendingQuick(true);
    try {
      if (raw.toLowerCase().startsWith('buy ') || raw.toLowerCase().startsWith('add ')) {
        const item = raw.slice(4).trim();
        if (item) {
          await addGroceryItem({
            familyId,
            name: item,
            quantity: '',
            category: 'Other',
            addedBy: currentMember.uid,
            addedByName: currentMember.displayName,
          });
          onNudgeToast(`Added "${item}" to Groceries`);
        }
      } else if (raw.startsWith('@')) {
        const statusText = raw.slice(1).trim();
        if (statusText) {
          await updateMemberWhereabouts({
            familyId,
            memberId: currentMember.id,
            whereabouts: statusText,
            etaText: '',
          });
          onNudgeToast(`Updated status: ${statusText}`);
        }
      } else {
        await sendChatMessage({
          familyId,
          text: raw,
          messageType: 'text',
          senderId: currentMember.uid,
          senderName: currentMember.displayName,
          senderColor: currentMember.avatarColor,
        });
        onNudgeToast(cfg.isSolo ? 'Saved to Notes' : `Sent to ${cfg.label} Chat`);
      }
      setQuickPrompt('');
    } finally {
      setSendingQuick(false);
    }
  };

  const nextMilestone = upcomingMilestones[0];

  return (
    <div className="space-y-4">
      {/* Greeting + Quick Check-In Row */}
      <div className="pt-1 flex items-end justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D]">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              month: 'short',
              day: 'numeric',
            })}
          </p>
          <h1 className="font-display text-[24px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-tight tracking-[-0.025em] truncate">
            {getGreeting()}
            {currentMember ? `, ${currentMember.displayName}` : ''}.
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!currentMember) return;
            setWhereaboutsInput(currentMember.whereabouts || cfg.whereaboutsPresets[0] || 'At Home');
            setEtaInput(currentMember.etaText || '');
            setEditingStatus((v) => !v);
          }}
          className="min-h-[40px] px-3.5 liquid-glass-pill text-xs font-semibold text-[#0066CC] dark:text-[#0A84FF] flex items-center gap-1.5 shrink-0 tap-feedback cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span className="whitespace-nowrap">Check In</span>
        </button>
      </div>

      {/* Inline Status Updater */}
      <AnimatePresence initial={false}>
        {editingStatus && currentMember && (
          <motion.form
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
            onSubmit={handleSaveStatus}
            className="liquid-glass squircle-card p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                {cfg.isSolo ? 'Update status & ETA' : 'Update whereabouts & ETA'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingStatus(false)}
                className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {cfg.whereaboutsPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setWhereaboutsInput(preset)}
                  className={`min-h-[34px] px-3 squircle-icon text-xs font-medium tap-feedback cursor-pointer ${
                    whereaboutsInput === preset
                      ? 'bg-[#0066CC] dark:bg-[#0071E3] text-white'
                      : 'liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={whereaboutsInput}
              onChange={(e) => setWhereaboutsInput(e.target.value)}
              placeholder={`Status (e.g. ${cfg.whereaboutsPresets[0]})`}
              maxLength={80}
              required
              className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
            />
            <input
              type="text"
              value={etaInput}
              onChange={(e) => setEtaInput(e.target.value)}
              placeholder={cfg.isSolo ? 'Note or timer (e.g. Until 5:00 PM)' : 'Arrival time (e.g. Home by 8:30 PM)'}
              maxLength={80}
              className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-[#6E6E73] dark:text-[#98989D] cursor-pointer">
              <input
                type="checkbox"
                checked={alsoShareChat}
                onChange={(e) => setAlsoShareChat(e.target.checked)}
                className="w-4 h-4 accent-[#0066CC] rounded"
              />
              <span>{cfg.isSolo ? 'Log check-in to Notes' : `Share update in ${cfg.label} Chat`}</span>
            </label>
            <button
              type="submit"
              disabled={savingStatus}
              className="w-full min-h-[44px] px-4 py-2 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-sm font-semibold flex items-center justify-center gap-2 tap-feedback cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{savingStatus ? 'Saving...' : 'Save Status'}</span>
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Presence Strip or Solo Status Card */}
      <section aria-label={cfg.presenceTitle} className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="font-display text-xs font-semibold text-[#6E6E73] dark:text-[#98989D]">
            {cfg.presenceTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('chat')}
            className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] flex items-center gap-0.5 cursor-pointer"
          >
            <span>{cfg.isSolo ? 'Notes' : `${cfg.label} Chat`}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {cfg.isSolo && currentMember ? (
          <button
            type="button"
            onClick={() => {
              setWhereaboutsInput(currentMember.whereabouts || cfg.whereaboutsPresets[0] || 'At Home');
              setEtaInput(currentMember.etaText || '');
              setEditingStatus(true);
            }}
            className="w-full bento-card squircle-tile p-3.5 text-left flex items-center justify-between gap-3 tap-feedback cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-9 h-9 squircle-icon ${avatarClasses(currentMember.avatarColor).bg} ${avatarClasses(currentMember.avatarColor).text} flex items-center justify-center text-xs font-semibold shrink-0`}
              >
                {getInitials(currentMember.displayName)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                  {currentMember.whereabouts || cfg.whereaboutsPresets[0]}
                </p>
                <p className="text-xs text-[#6E6E73] dark:text-[#98989D] truncate">
                  {currentMember.etaText ? currentMember.etaText : 'Tap to update your status or focus'}
                </p>
              </div>
            </div>
            <span className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] shrink-0">
              Update
            </span>
          </button>
        ) : (
          <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
            {members.map((m) => {
              const av = avatarClasses(m.avatarColor);
              const isSelf = m.id === currentMember?.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (isSelf) {
                      setWhereaboutsInput(m.whereabouts || cfg.whereaboutsPresets[0] || 'At Home');
                      setEtaInput(m.etaText || '');
                      setEditingStatus(true);
                    } else {
                      onNavigate('chat');
                    }
                  }}
                  className="min-w-[148px] max-w-[164px] bento-card squircle-tile p-3 text-left flex flex-col justify-between gap-2.5 shrink-0 tap-feedback cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-8 h-8 squircle-icon ${av.bg} ${av.text} flex items-center justify-center text-xs font-semibold shrink-0`}
                    >
                      {getInitials(m.displayName)}
                    </div>
                    {m.etaText && (
                      <span className="text-[11px] font-mono text-[#0F766E] dark:text-[#2DD4BF] flex items-center gap-0.5 truncate">
                        <Clock className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{m.etaText}</span>
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                      {m.displayName}
                    </p>
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                      {m.whereabouts || 'At Home'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Circles Shortcut Card / Bar */}
      {circlesCount <= 1 ? (
        <section className="bento-card squircle-card p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 squircle-icon liquid-glass-subtle text-[#0066CC] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Add a Friends or Family Circle
                </h2>
                <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                  Keep your Solo space and switch circles anytime from the top bar.
                </p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenCreateCircle('create')}
              className="min-h-[42px] px-3 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-semibold flex items-center justify-center gap-1.5 tap-feedback cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Circle</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenCreateCircle('join')}
              className="min-h-[42px] px-3 squircle-control liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-semibold flex items-center justify-center gap-1.5 tap-feedback cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#0A84FF]" />
              <span>Join with Code</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="bento-card squircle-tile px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-xs text-[#6E6E73] dark:text-[#98989D] truncate">
            {circlesCount} circles · Switch at top
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenCreateCircle('create')}
              className="text-xs font-semibold text-[#0066CC] dark:text-[#0A84FF] flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Circle</span>
            </button>
            <span className="text-[#E6E6E4] dark:text-[#26272C]" aria-hidden="true">
              |
            </span>
            <button
              type="button"
              onClick={() => onOpenCreateCircle('join')}
              className="text-xs font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
            >
              Join
            </button>
          </div>
        </div>
      )}

      {/* Primary 2-Column Asymmetric Bento Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Schedule Tile */}
        <button
          type="button"
          onClick={() => onNavigate('schedule')}
          className="bento-card squircle-card p-4 text-left flex flex-col justify-between min-h-[136px] tap-feedback cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="w-8 h-8 squircle-icon liquid-glass-subtle text-[#0066CC] dark:text-[#0A84FF] flex items-center justify-center">
              <CalendarHeart className="w-4 h-4" />
            </div>
            {nextMilestone && (
              <span className="text-[11px] font-mono font-semibold text-[#0066CC] dark:text-[#0A84FF]">
                {formatRelativeDayLabel(nextMilestone.days)}
              </span>
            )}
          </div>

          <div className="space-y-0.5 mt-3">
            <p className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              Next Date
            </p>
            <p className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {nextMilestone ? nextMilestone.title : 'No upcoming dates'}
            </p>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
              {nextMilestone
                ? `${nextMilestone.kind} · ${formatShortDate(nextMilestone.date)}`
                : 'Tap to add birthdays'}
            </p>
          </div>
        </button>

        {/* Finance / Cards Tile */}
        <button
          type="button"
          onClick={() => onNavigate('finance')}
          className="bento-card squircle-card p-4 text-left flex flex-col justify-between min-h-[136px] tap-feedback cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="w-8 h-8 squircle-icon liquid-glass-subtle text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center">
              <CardIcon className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              {cards.length} {cards.length === 1 ? 'card' : 'cards'}
            </span>
          </div>

          <div className="space-y-0.5 mt-3">
            <p className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              Available Credit
            </p>
            <p className="font-mono text-lg font-bold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums truncate">
              {cards.length > 0 ? formatCurrency(financeSummary.totalAvailable) : 'Add card'}
            </p>
            <p className="text-[11px] text-[#0F766E] dark:text-[#2DD4BF] font-medium truncate">
              {financeSummary.usableCards.length > 0
                ? `Use: ${financeSummary.usableCards[0].nickname}`
                : financeSummary.nextDueCard
                  ? `Due ${formatShortDate(financeSummary.nextDueCard.dueDate)}`
                  : 'Track limits & dues'}
            </p>
          </div>
        </button>
      </div>

      {/* Today's Meals Bento Card */}
      <section className="bento-card squircle-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Utensils className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />
            <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Today&apos;s Meals
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] cursor-pointer"
          >
            Plan
          </button>
        </div>

        {todaysMeals.length === 0 ? (
          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="w-full py-2.5 text-left text-xs text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
          >
            No meals planned today — tap to add breakfast, lunch, or dinner options.
          </button>
        ) : (
          <div className="divide-y divide-[#E6E6E4] dark:divide-[#26272B]">
            {todaysMeals.map((meal) => (
              <div key={meal.id} className="py-2.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    {meal.title}
                  </p>
                  {(meal.cookName || meal.dietaryNote) && (
                    <p className="text-xs text-[#6E6E73] dark:text-[#98989D] mt-0.5 truncate">
                      {[meal.cookName ? `Chef: ${meal.cookName}` : '', meal.dietaryNote]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                </div>
                <span className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] capitalize shrink-0">
                  {meal.slot}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Errands & Tasks Bento Card */}
      <section className="bento-card squircle-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <ShoppingBag className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF] shrink-0" />
            <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {cfg.listsNavTitle}
            </h2>
            <span className="text-[11px] font-mono text-[#6E6E73] dark:text-[#98989D] shrink-0">
              {openGroceries.length + openTasks.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lists')}
            className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] shrink-0 cursor-pointer"
          >
            View All
          </button>
        </div>

        {openGroceries.length === 0 && openTasks.length === 0 ? (
          <p className="text-xs text-[#6E6E73] dark:text-[#98989D] py-1">
            {cfg.emptyAllListsText}
          </p>
        ) : (
          <div className="divide-y divide-[#E6E6E4] dark:divide-[#26272B]">
            {openGroceries.slice(0, 3).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() =>
                  toggleGroceryItem({
                    familyId,
                    itemId: g.id,
                    checked: true,
                    checkedByName: currentMember?.displayName || 'Member',
                  })
                }
                className="w-full min-h-[44px] py-2 flex items-center justify-between gap-2 text-left tap-feedback cursor-pointer"
              >
                <span className="flex items-center gap-3 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                  <span className="w-5 h-5 squircle-mini border border-[#D4D4D0] dark:border-[#3A3B42] bg-[#F7F7F5] dark:bg-[#1E1F24] shrink-0" />
                  <span className="truncate">{g.name}</span>
                </span>
                <span className="text-xs text-[#6E6E73] dark:text-[#98989D] shrink-0">
                  {g.quantity || 'Grocery'}
                </span>
              </button>
            ))}

            {openTasks.slice(0, 3).map((t) => (
              <div
                key={t.id}
                className="min-h-[48px] py-2 flex items-center justify-between gap-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    toggleFamilyTask({ familyId, taskId: t.id, completed: true })
                  }
                  className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                >
                  <span className="w-5 h-5 squircle-mini border border-[#D4D4D0] dark:border-[#3A3B42] bg-[#F7F7F5] dark:bg-[#1E1F24] flex items-center justify-center shrink-0">
                    {t.completed && <Check className="w-3.5 h-3.5 text-[#0066CC]" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-[#1D1D1F] dark:text-[#F5F5F7] truncate">{t.title}</p>
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                      {t.assigneeName}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleNudge(t)}
                  className="min-h-[36px] px-3 squircle-icon liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-medium flex items-center gap-1 shrink-0 tap-feedback cursor-pointer"
                >
                  <BellRing className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#0A84FF]" />
                  <span>Remind</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Upcoming Dates Compact Preview */}
      {upcomingMilestones.length > 1 && (
        <section className="bento-card squircle-card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Coming Up
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] cursor-pointer"
            >
              Calendar
            </button>
          </div>
          <div className="divide-y divide-[#E6E6E4] dark:divide-[#26272B]">
            {upcomingMilestones.slice(1, 4).map((item) => (
              <div
                key={item.id}
                className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#6E6E73] dark:text-[#98989D]">
                    {item.kind} · {formatShortDate(item.date)}
                  </p>
                </div>
                <span className="text-xs font-mono font-medium text-[#0066CC] dark:text-[#0A84FF] shrink-0">
                  {formatRelativeDayLabel(item.days)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Floating Liquid Glass Quick-Command Pill */}
      <form
        onSubmit={handleQuickPromptSubmit}
        className="fixed bottom-[calc(max(0.625rem,env(safe-area-inset-bottom))+68px)] left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-[406px] z-30 liquid-glass-pill px-2 py-1 flex items-center gap-2"
      >
        <input
          type="text"
          value={quickPrompt}
          onChange={(e) => setQuickPrompt(e.target.value)}
          placeholder={cfg.quickCommandPlaceholder}
          maxLength={240}
          className="flex-1 min-h-[36px] pl-3 bg-transparent text-xs text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#58585E] dark:placeholder:text-[#9D9DA6] focus:outline-none"
        />
        <button
          type="submit"
          disabled={sendingQuick || !quickPrompt.trim()}
          aria-label="Send quick update"
          className="min-h-[34px] min-w-[34px] rounded-full bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] disabled:opacity-40 text-white flex items-center justify-center tap-feedback cursor-pointer"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
