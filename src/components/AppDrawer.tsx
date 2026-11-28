import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Check,
  CheckSquare,
  Compass,
  CreditCard,
  Home,
  LogOut,
  MessageCircle,
  Moon,
  NotebookPen,
  Plus,
  Search,
  Settings,
  Sun,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  Family,
  FamilyEvent,
  FamilyMember,
  FamilyTask,
  GroceryItem,
  UserCircleMembership,
} from '../types/family';
import { getCircleConfig } from '../lib/circleConfig';
import { ThemeMode } from '../hooks/useTheme';
import { avatarClasses, getInitials } from '../lib/utils';
import { NavTab } from './BottomNav';
import { BrandLogo } from './BrandLogo';

interface AppDrawerProps {
  open: boolean;
  onClose: () => void;
  family: Family;
  circles: UserCircleMembership[];
  currentMember: FamilyMember | undefined;
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onSelectCircle: (circleId: string) => void;
  onOpenCreateCircle: (mode: 'create' | 'join') => void;
  onOpenWalkthrough: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onNewAction: () => void;
  onSignOut: () => void;
  recentEvents: FamilyEvent[];
  recentTasks: FamilyTask[];
  recentGroceries: GroceryItem[];
}

export const AppDrawer: React.FC<AppDrawerProps> = ({
  open,
  onClose,
  family,
  circles,
  currentMember,
  theme,
  onToggleTheme,
  activeTab,
  onSelectTab,
  onSelectCircle,
  onOpenCreateCircle,
  onOpenWalkthrough,
  onOpenSearch,
  onOpenSettings,
  onNewAction,
  onSignOut,
  recentEvents,
  recentTasks,
  recentGroceries,
}) => {
  const av = avatarClasses(currentMember?.avatarColor || 'cyan');
  const cfg = getCircleConfig(family.circleType);

  const navItems: {
    id: NavTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'schedule', label: 'Schedule & Meals', icon: CalendarDays },
    { id: 'lists', label: cfg.listsNavTitle, icon: CheckSquare },
    {
      id: 'chat',
      label: cfg.isSolo ? 'Private Notes' : `${cfg.label} Chat`,
      icon: cfg.isSolo ? NotebookPen : MessageCircle,
    },
    { id: 'finance', label: cfg.financeTitle, icon: CreditCard },
  ];

  const recentItems = [
    ...recentEvents.slice(0, 2).map((e) => ({ id: e.id, title: e.title, tab: 'schedule' as NavTab })),
    ...recentTasks.slice(0, 2).map((t) => ({ id: t.id, title: t.title, tab: 'lists' as NavTab })),
    ...recentGroceries.slice(0, 1).map((g) => ({ id: g.id, title: g.name, tab: 'lists' as NavTab })),
  ].slice(0, 4);

  const circleList: Pick<
    UserCircleMembership,
    'circleId' | 'name' | 'circleType' | 'role' | 'avatarColor'
  >[] =
    circles.length > 0
      ? circles
      : [
          {
            circleId: family.id,
            name: family.name,
            circleType: family.circleType || 'family',
            role: currentMember?.role || 'owner',
            avatarColor: currentMember?.avatarColor || 'cyan',
          },
        ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-black/30 dark:bg-black/60 backdrop-blur-[2px] flex justify-start"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
            aria-label="App navigation rail"
            className="w-[240px] h-full liquid-glass border-y-0 border-l-0 flex flex-col justify-between p-4"
          >
            <div className="flex-1 min-h-0 space-y-4 overflow-y-auto pr-0.5">
              {/* Brand Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <BrandLogo size="sm" />
                  <span className="font-display font-semibold text-sm text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                    OurCircle
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close navigation menu"
                  className="min-h-[36px] min-w-[36px] squircle-icon hover:bg-black/5 dark:hover:bg-white/10 text-[#6E6E73] dark:text-[#98989D] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Entry + Search Trigger */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onNewAction();
                  }}
                  className="w-full min-h-[40px] px-3 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-medium flex items-center justify-center gap-1.5 tap-feedback cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Entry</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSearch();
                  }}
                  className="w-full min-h-[38px] px-3 squircle-control liquid-glass-subtle text-[#6E6E73] dark:text-[#98989D] text-xs flex items-center justify-between tap-feedback cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Search className="w-3.5 h-3.5" />
                    <span>Search</span>
                  </span>
                  <kbd className="font-mono text-[11px] px-1.5 py-0.5 squircle-mini bg-[#F7F7F5]/80 dark:bg-[#0C0C0E]/70 border border-[#E6E6E4] dark:border-[#2C2C30]">
                    ⌘K
                  </kbd>
                </button>
              </div>

              {/* Primary Navigation */}
              <nav className="space-y-0.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        onClose();
                      }}
                      className={`w-full min-h-[40px] px-2.5 squircle-icon text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                        active
                          ? 'liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7]'
                          : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Circles Quick Switcher */}
              <div className="pt-2 border-t border-[#E6E6E4] dark:border-[#2C2C30] space-y-1.5">
                <div className="flex items-center justify-between px-2">
                  <p className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                    Circles
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCreateCircle('create');
                    }}
                    className="text-[11px] font-medium text-[#0066CC] dark:text-[#0A84FF] flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New</span>
                  </button>
                </div>
                <div className="space-y-0.5">
                  {circleList.map((c) => {
                    const isActive = c.circleId === family.id;
                    const TypeIcon =
                      c.circleType === 'solo'
                        ? User
                        : c.circleType === 'friends'
                          ? Users
                          : Home;
                    return (
                      <button
                        key={c.circleId}
                        type="button"
                        onClick={() => {
                          onClose();
                          if (!isActive) onSelectCircle(c.circleId);
                        }}
                        className={`w-full min-h-[34px] px-2 squircle-icon flex items-center justify-between gap-2 text-left text-xs cursor-pointer ${
                          isActive
                            ? 'bg-[#0066CC]/10 dark:bg-[#0A84FF]/15 text-[#1D1D1F] dark:text-[#F5F5F7] font-medium'
                            : 'hover:bg-black/5 dark:hover:bg-white/5 text-[#6E6E73] dark:text-[#98989D]'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <TypeIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{c.name}</span>
                        </span>
                        {isActive && (
                          <Check className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#0A84FF] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Recent Household History */}
              {recentItems.length > 0 && (
                <div className="pt-2 border-t border-[#E6E6E4] dark:border-[#2C2C30] space-y-1.5">
                  <p className="px-2 text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                    Recent Activity
                  </p>
                  <div className="space-y-0.5">
                    {recentItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(item.tab);
                          onClose();
                        }}
                        className="w-full min-h-[34px] px-2 squircle-icon hover:bg-black/5 dark:hover:bg-white/5 text-left text-xs text-[#1D1D1F] dark:text-[#F5F5F7] truncate block cursor-pointer"
                      >
                        {item.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Profile, Feature Tour & Settings Menu */}
            <div className="shrink-0 pt-3 border-t border-[#E6E6E4] dark:border-[#2C2C30] space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                >
                  <div
                    className={`w-8 h-8 squircle-icon ${av.bg} ${av.text} flex items-center justify-center text-xs font-semibold shrink-0`}
                  >
                    {getInitials(currentMember?.displayName || 'Member')}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                      {currentMember?.displayName || 'Member'}
                    </p>
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                      {family.name} · {cfg.label}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label="Toggle theme"
                  className="min-h-[36px] min-w-[36px] squircle-icon hover:bg-black/5 dark:hover:bg-white/10 text-[#6E6E73] dark:text-[#98989D] flex items-center justify-center cursor-pointer"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWalkthrough();
                }}
                className="w-full min-h-[34px] px-2.5 squircle-icon liquid-glass-subtle text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Feature Walkthrough</span>
              </button>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="min-h-[36px] px-2.5 squircle-icon liquid-glass-subtle text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSignOut();
                  }}
                  className="min-h-[36px] px-2.5 squircle-icon liquid-glass-subtle text-xs font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
