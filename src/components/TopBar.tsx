import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Home,
  KeyRound,
  LogOut,
  Menu,
  Plus,
  Search,
  User,
  Users,
  WifiOff,
} from 'lucide-react';
import { CircleType, Family, FamilyMember, UserCircleMembership } from '../types/family';
import { avatarClasses, getInitials } from '../lib/utils';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  family: Family;
  circles: UserCircleMembership[];
  currentMember: FamilyMember | undefined;
  userEmail: string;
  isOnline: boolean;
  onSelectCircle: (circleId: string) => void;
  onOpenCreateCircle: (mode: 'create' | 'join') => void;
  onOpenDrawer: () => void;
  onOpenSearch: () => void;
  onOpenFamilySheet: () => void;
  onSignOut: () => void;
}

function CircleTypeIcon({ type, className }: { type?: CircleType; className?: string }) {
  if (type === 'solo') return <User className={className} />;
  if (type === 'friends') return <Users className={className} />;
  return <Home className={className} />;
}

function circleTypeLabel(type?: CircleType): string {
  if (type === 'solo') return 'Solo';
  if (type === 'friends') return 'Friends';
  return 'Family';
}

export const TopBar: React.FC<TopBarProps> = ({
  family,
  circles,
  currentMember,
  userEmail,
  isOnline,
  onSelectCircle,
  onOpenCreateCircle,
  onOpenDrawer,
  onOpenSearch,
  onOpenFamilySheet,
  onSignOut,
}) => {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const av = avatarClasses(currentMember?.avatarColor || 'cyan');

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
    <>
      <header className="shrink-0 relative z-40 h-[52px] liquid-glass border-x-0 border-t-0">
        <div className="h-full px-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Open navigation menu"
              className="min-h-[42px] min-w-[42px] squircle-icon hover:bg-black/5 dark:hover:bg-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center tap-feedback cursor-pointer shrink-0"
            >
              <Menu className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setSwitcherOpen((prev) => !prev)}
              aria-expanded={switcherOpen}
              aria-haspopup="menu"
              aria-label="Switch circle"
              className="min-h-[40px] max-w-[205px] px-2 squircle-icon hover:bg-black/5 dark:hover:bg-white/10 flex items-center gap-1.5 min-w-0 tap-feedback cursor-pointer"
            >
              <BrandLogo size="sm" />
              <div className="flex items-center gap-1 min-w-0">
                <CircleTypeIcon
                  type={family.circleType}
                  className="w-3.5 h-3.5 text-[#0066CC] dark:text-[#0A84FF] shrink-0"
                />
                <span className="font-display font-semibold text-[13px] text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                  {family.name}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D] shrink-0 transition-transform duration-150 ${
                    switcherOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            {!isOnline && (
              <span
                title="Offline — edits sync when online"
                className="min-h-[28px] px-2 squircle-icon bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800 flex items-center gap-1 text-[11px] font-medium"
              >
                <WifiOff className="w-3 h-3" />
              </span>
            )}

            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search circle"
              className="min-h-[42px] min-w-[40px] squircle-icon hover:bg-black/5 dark:hover:bg-white/10 text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center tap-feedback cursor-pointer"
            >
              <Search className="w-[17px] h-[17px]" />
            </button>

            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="min-h-[42px] min-w-[40px] squircle-icon hover:bg-black/5 dark:hover:bg-white/10 text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center tap-feedback cursor-pointer"
            >
              <LogOut className="w-[17px] h-[17px]" />
            </button>

            <button
              type="button"
              onClick={onOpenFamilySheet}
              aria-label="Settings and circle"
              className="min-h-[42px] min-w-[40px] p-1 squircle-icon hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center tap-feedback cursor-pointer"
            >
              <div
                className={`w-7 h-7 squircle-icon ${av.bg} ${av.text} ring-1 ${av.ring} flex items-center justify-center text-[11px] font-semibold`}
              >
                {currentMember ? getInitials(currentMember.displayName) : <Users className="w-3.5 h-3.5" />}
              </div>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {switcherOpen && (
          <div
            className="fixed inset-0 z-50 flex justify-center items-start pt-[56px]"
            onClick={() => setSwitcherOpen(false)}
          >
            <div className="w-full max-w-[430px] px-3 flex justify-start">
              <motion.div
                role="menu"
                aria-label="Circles"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                onClick={(e) => e.stopPropagation()}
                className="w-[288px] bento-card squircle-card p-2 space-y-1.5 shadow-lg"
              >
                <div className="px-2.5 pt-1 pb-1 border-b border-[#E6E6E4] dark:border-[#26272C]">
                  <p className="text-[11px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Switch Circle
                  </p>
                  {userEmail && (
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                      {userEmail}
                    </p>
                  )}
                </div>

                <div className="max-h-[240px] overflow-y-auto space-y-0.5">
                  {circleList.map((item) => {
                    const isActive = item.circleId === family.id;
                    return (
                      <button
                        key={item.circleId}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setSwitcherOpen(false);
                          if (!isActive) {
                            onSelectCircle(item.circleId);
                          }
                        }}
                        className={`w-full min-h-[44px] px-2.5 py-1.5 squircle-icon flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#0066CC]/10 dark:bg-[#0A84FF]/15 text-[#1D1D1F] dark:text-[#F5F5F7]'
                            : 'hover:bg-black/5 dark:hover:bg-white/5 text-[#1D1D1F] dark:text-[#F5F5F7]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 squircle-icon flex items-center justify-center shrink-0 ${
                              isActive
                                ? 'bg-[#0066CC] dark:bg-[#0071E3] text-white'
                                : 'liquid-glass-subtle text-[#6E6E73] dark:text-[#98989D]'
                            }`}
                          >
                            <CircleTypeIcon type={item.circleType} className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{item.name}</p>
                            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                              {circleTypeLabel(item.circleType)}
                            </p>
                          </div>
                        </div>
                        {isActive && (
                          <Check className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-1 border-t border-[#E6E6E4] dark:border-[#26272C] grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      onOpenCreateCircle('create');
                    }}
                    className="min-h-[38px] px-2.5 squircle-icon bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-semibold flex items-center justify-center gap-1 tap-feedback cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      onOpenCreateCircle('join');
                    }}
                    className="min-h-[38px] px-2.5 squircle-icon liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-medium flex items-center justify-center gap-1 tap-feedback cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Join Code</span>
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
