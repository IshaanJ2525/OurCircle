import React, { useState } from 'react';
import { enablePush, pushPermission, pushSupported, signOutAndUnregister } from '../lib/push';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Check,
  Compass,
  Copy,
  Home,
  LogOut,
  Moon,
  Plus,
  Sun,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  addManagedFamilyMember,
  leaveFamilyWorkspace,
  removeFamilyMember,
  updateCircleSettings,
  updateMemberProfile,
} from '../lib/familyService';
import { getCircleConfig } from '../lib/circleConfig';
import { AvatarColor, CircleType, Family, FamilyMember, UserCircleMembership } from '../types/family';
import { ThemeMode } from '../hooks/useTheme';
import { avatarClasses, formatShortDate, getInitials, triggerBrowserNotification } from '../lib/utils';
import { PWAInstallButton } from './PWAInstallButton';

interface FamilySheetProps {
  open: boolean;
  onClose: () => void;
  family: Family;
  circles: UserCircleMembership[];
  members: FamilyMember[];
  currentMember: FamilyMember | undefined;
  currentUserId: string;
  userEmail: string;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  onOpenWalkthrough: () => void;
  onSignOut: () => void;
  onLeftFamily: () => void;
}

const COLORS: AvatarColor[] = ['cyan', 'teal', 'sky', 'indigo', 'slate'];

export const FamilySheet: React.FC<FamilySheetProps> = ({
  open,
  onClose,
  family,
  circles,
  members,
  currentMember,
  currentUserId,
  userEmail,
  theme,
  onSetTheme,
  onOpenWalkthrough,
  onSignOut,
  onLeftFamily,
}) => {
  const [copied, setCopied] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberBirthday, setNewMemberBirthday] = useState('');
  const [newMemberColor, setNewMemberColor] = useState<AvatarColor>('teal');

  const [editingSelf, setEditingSelf] = useState(false);
  const [myName, setMyName] = useState(currentMember?.displayName || '');
  const [myBirthday, setMyBirthday] = useState(currentMember?.birthday || '');
  const [myColor, setMyColor] = useState<AvatarColor>(currentMember?.avatarColor || 'cyan');

  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    pushPermission()
  );
  const [busy, setBusy] = useState(false);

  const isOwner = currentMember?.role === 'owner';
  const cfg = getCircleConfig(family.circleType);

  const handleSwitchCircleType = async (nextType: CircleType) => {
    if (!isOwner || nextType === (family.circleType || 'family')) return;
    setBusy(true);
    try {
      await updateCircleSettings({
        familyId: family.id,
        uid: currentUserId,
        circleType: nextType,
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(family.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleEnableNotifications = async () => {
    if (!pushSupported()) return;
    const perm = await enablePush(currentUserId);
    setNotifPerm(perm);
    if (perm === 'granted') {
      triggerBrowserNotification(
        'OurCircle Alerts Enabled',
        cfg.isSolo
          ? 'You will receive task and schedule reminders here.'
          : `You will receive ${cfg.label.toLowerCase()} reminders here.`
      );
    }
  };

  const handleAddManaged = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName.trim()) return;
    setBusy(true);
    try {
      await addManagedFamilyMember({
        familyId: family.id,
        displayName: newMemberName,
        birthday: newMemberBirthday,
        avatarColor: newMemberColor,
      });
      setNewMemberName('');
      setNewMemberBirthday('');
      setShowAddMember(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSelf = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMember || !myName.trim()) return;
    setBusy(true);
    try {
      await updateMemberProfile({
        familyId: family.id,
        memberId: currentMember.id,
        displayName: myName,
        birthday: myBirthday,
        avatarColor: myColor,
      });
      setEditingSelf(false);
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (isOwner) return;
    setBusy(true);
    try {
      const fallbackCircleId =
        circles.find((c) => c.circleId !== family.id)?.circleId || '';
      await leaveFamilyWorkspace(family.id, currentUserId, fallbackCircleId);
      onLeftFamily();
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Settings and Household"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.34 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 450) {
                onClose();
              }
            }}
            className="w-full max-w-[430px] liquid-glass squircle-sheet border-x-0 border-b-0 max-h-[88dvh] flex flex-col overflow-hidden"
          >
            <div className="w-10 h-1.5 bg-[#1D1D1F]/15 dark:bg-white/20 squircle-mini mx-auto mt-3 shrink-0" />

            <div className="px-5 py-3.5 border-b border-[#E6E6E4] dark:border-[#2C2C30] flex items-center justify-between">
              <div className="min-w-0">
                <h2 className="font-display text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                  Settings &middot; {family.name}
                </h2>
                <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                  {userEmail}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="min-h-[44px] min-w-[44px] squircle-icon hover:bg-[#F2F2F0] dark:hover:bg-[#2C2C30] text-[#6E6E73] dark:text-[#98989D] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              {/* Appearance Toggle (Light & Dark Mode) */}
              <div className="squircle-tile liquid-glass-subtle p-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Appearance
                  </p>
                  <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                    {theme === 'dark' ? 'Dark appearance' : 'Warm Alabaster light'}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 bg-[#E6E6E4]/65 dark:bg-[#2C2C30]/80 squircle-icon">
                  <button
                    type="button"
                    onClick={() => onSetTheme('light')}
                    className={`min-h-[34px] px-3 squircle-mini text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                      theme === 'light'
                        ? 'bg-white text-[#1D1D1F] shadow-xs'
                        : 'text-[#6E6E73] dark:text-[#98989D]'
                    }`}
                  >
                    <Sun className="w-3.5 h-3.5" />
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTheme('dark')}
                    className={`min-h-[34px] px-3 squircle-mini text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                      theme === 'dark'
                        ? 'bg-[#1C1C1F] text-[#F5F5F7] shadow-xs'
                        : 'text-[#6E6E73] dark:text-[#98989D]'
                    }`}
                  >
                    <Moon className="w-3.5 h-3.5" />
                    <span>Dark</span>
                  </button>
                </div>
              </div>

              {/* Circle Mode Switcher (Owner) */}
              <div className="squircle-tile liquid-glass-subtle p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Circle Mode
                    </p>
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                      {cfg.isSolo
                        ? 'Private space just for you'
                        : cfg.type === 'friends'
                          ? 'Shared hangouts, plans & splits'
                          : 'Household schedules, meals & lists'}
                    </p>
                  </div>
                  {!isOwner && (
                    <span className="text-[11px] font-medium text-[#0066CC] dark:text-[#0A84FF]">
                      {cfg.label}
                    </span>
                  )}
                </div>
                {isOwner && (
                  <div className="grid grid-cols-3 gap-1 p-1 bg-[#E6E6E4]/65 dark:bg-[#2C2C30]/80 squircle-icon">
                    {(
                      [
                        { id: 'solo', label: 'Solo', Icon: User },
                        { id: 'friends', label: 'Friends', Icon: Users },
                        { id: 'family', label: 'Family', Icon: Home },
                      ] as const
                    ).map(({ id, label, Icon }) => {
                      const active = (family.circleType || 'family') === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSwitchCircleType(id)}
                          className={`min-h-[34px] px-2 squircle-mini text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                            active
                              ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                              : 'text-[#6E6E73] dark:text-[#98989D]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Install App Prompt */}
              <PWAInstallButton variant="full" />

              {/* Feature Walkthrough Replay */}
              <div className="squircle-tile liquid-glass-subtle p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 squircle-icon liquid-glass-subtle flex items-center justify-center text-[#0066CC] dark:text-[#0A84FF] shrink-0">
                    <Compass className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Feature Walkthrough
                    </p>
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                      Quick tour of Solo, Friends &amp; Family circles
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWalkthrough();
                  }}
                  className="min-h-[36px] px-3 squircle-icon liquid-glass-subtle text-[#0066CC] dark:text-[#0A84FF] text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Replay
                </button>
              </div>

              {/* Invite Code Card (Friends & Family only) */}
              {!cfg.isSolo && (
                <div className="squircle-tile liquid-glass-subtle p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#0066CC] dark:text-[#0A84FF]">
                      {cfg.label} Invite Code
                    </p>
                    <p className="font-mono text-lg font-bold tracking-wider text-[#1D1D1F] dark:text-[#F5F5F7] mt-0.5">
                      {family.inviteCode}
                    </p>
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                      {cfg.type === 'friends'
                        ? 'Share to invite friends into your circle'
                        : 'Share to add family accounts'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="min-h-[44px] px-3.5 squircle-control liquid-glass-subtle text-[#0066CC] dark:text-[#0A84FF] text-xs font-semibold flex items-center gap-1.5 shrink-0 tap-feedback cursor-pointer"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}

              {/* Push Notifications */}
              <div className="squircle-tile liquid-glass-subtle p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 squircle-icon liquid-glass-subtle flex items-center justify-center text-[#0066CC] dark:text-[#0A84FF] shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Push Reminders
                    </p>
                    <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate">
                      {notifPerm === 'granted'
                        ? 'Active on this phone'
                        : notifPerm === 'denied'
                          ? 'Blocked in browser settings'
                          : `Enable ${cfg.taskSingular} alert notifications`}
                    </p>
                  </div>
                </div>
                {notifPerm === 'default' && (
                  <button
                    type="button"
                    onClick={handleEnableNotifications}
                    className="min-h-[38px] px-3 squircle-icon bg-[#0066CC] dark:bg-[#0071E3] text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Enable
                  </button>
                )}
              </div>

              {/* Self Profile Edit */}
              {currentMember && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      Your Profile
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setMyName(currentMember.displayName);
                        setMyBirthday(currentMember.birthday);
                        setMyColor(currentMember.avatarColor);
                        setEditingSelf((v) => !v);
                      }}
                      className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] cursor-pointer"
                    >
                      {editingSelf ? 'Cancel' : 'Edit'}
                    </button>
                  </div>
                  {editingSelf && (
                    <form
                      onSubmit={handleSaveSelf}
                      className="squircle-tile border border-[#E6E6E4] dark:border-[#2C2C30] p-3.5 space-y-2.5 bg-[#F7F7F5] dark:bg-[#141416]"
                    >
                      <input
                        type="text"
                        value={myName}
                        onChange={(e) => setMyName(e.target.value)}
                        placeholder="Display name"
                        maxLength={80}
                        required
                        className="w-full min-h-[42px] px-3 py-2 squircle-control input-surface text-sm"
                      />
                      <input
                        type="date"
                        value={myBirthday}
                        onChange={(e) => setMyBirthday(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 squircle-control input-surface text-sm"
                      />
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {COLORS.map((c) => {
                            const cls = avatarClasses(c);
                            return (
                              <button
                                key={c}
                                type="button"
                                onClick={() => setMyColor(c)}
                                className={`w-7 h-7 squircle-icon ${cls.bg} ${
                                  myColor === c
                                    ? 'ring-2 ring-[#0066CC] dark:ring-[#0A84FF] ring-offset-1'
                                    : ''
                                } cursor-pointer`}
                                aria-label={c}
                              />
                            );
                          })}
                        </div>
                        <button
                          type="submit"
                          disabled={busy}
                          className="min-h-[38px] px-4 squircle-icon bg-[#0066CC] dark:bg-[#0071E3] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {/* Members Roster (hidden in Solo unless multiple profiles already exist) */}
              {(!cfg.isSolo || members.length > 1) && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                      {cfg.membersTitle} ({members.length})
                    </h3>
                    {isOwner && !cfg.isSolo && (
                      <button
                        type="button"
                        onClick={() => setShowAddMember((v) => !v)}
                        className="min-h-[34px] px-2.5 squircle-icon bg-[#F2F2F0] dark:bg-[#2C2C30] text-[#1D1D1F] dark:text-[#F5F5F7] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Add Profile</span>
                      </button>
                    )}
                  </div>

                  {showAddMember && isOwner && !cfg.isSolo && (
                    <form
                      onSubmit={handleAddManaged}
                      className="squircle-tile border border-[#E6E6E4] dark:border-[#2C2C30] p-3.5 space-y-2.5 bg-[#F7F7F5] dark:bg-[#141416]"
                    >
                      <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                        Add a profile without their own login for {cfg.taskPlural} &amp; birthdays.
                      </p>
                    <input
                      type="text"
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="Name (e.g. Maya)"
                      maxLength={80}
                      required
                      className="w-full min-h-[42px] px-3 py-2 squircle-control input-surface text-sm"
                    />
                    <input
                      type="date"
                      value={newMemberBirthday}
                      onChange={(e) => setNewMemberBirthday(e.target.value)}
                      className="w-full min-h-[42px] px-3 py-2 squircle-control input-surface text-sm"
                    />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {COLORS.map((c) => {
                          const cls = avatarClasses(c);
                          return (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setNewMemberColor(c)}
                              className={`w-7 h-7 squircle-icon ${cls.bg} ${
                                newMemberColor === c
                                  ? 'ring-2 ring-[#0066CC] dark:ring-[#0A84FF] ring-offset-1'
                                  : ''
                              } cursor-pointer`}
                              aria-label={c}
                            />
                          );
                        })}
                      </div>
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-[38px] px-3.5 squircle-icon bg-[#0066CC] dark:bg-[#0071E3] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </form>
                )}

                <div className="divide-y divide-[#E6E6E4] dark:divide-[#2C2C30] squircle-tile liquid-glass-subtle">
                  {members.map((m) => {
                    const av = avatarClasses(m.avatarColor);
                    return (
                      <div key={m.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 squircle-icon ${av.bg} ${av.text} flex items-center justify-center text-xs font-semibold shrink-0`}
                          >
                            {getInitials(m.displayName)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
                              {m.displayName}
                            </p>
                            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                              {m.role === 'owner' ? 'Owner' : 'Member'}
                              {m.birthday ? ` · ${formatShortDate(m.birthday)}` : ''}
                            </p>
                          </div>
                        </div>
                        {isOwner && m.id !== currentUserId && (
                          <button
                            type="button"
                            onClick={() => removeFamilyMember(family.id, m.id)}
                            aria-label={`Remove ${m.displayName}`}
                            className="min-h-[38px] min-w-[38px] squircle-icon text-[#6E6E73] dark:text-[#98989D] hover:text-rose-600 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-[#E6E6E4]/70 dark:border-[#2C2C30] liquid-glass-subtle flex items-center justify-between gap-3 pb-safe">
              {!isOwner ? (
                <button
                  type="button"
                  onClick={handleLeave}
                  disabled={busy}
                  className="min-h-[40px] px-3 text-xs font-medium text-rose-600 dark:text-rose-400 cursor-pointer"
                >
                  Leave {cfg.label}
                </button>
              ) : (
                <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                  {cfg.label} Owner
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  void signOutAndUnregister().catch(() => onSignOut());
                }}
                className="min-h-[42px] px-4 squircle-control liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-semibold flex items-center gap-1.5 tap-feedback cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
