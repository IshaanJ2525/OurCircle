import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Home, KeyRound, User as UserIcon, Users, X } from 'lucide-react';
import { createFamilyWorkspace, joinFamilyByInviteCode } from '../lib/familyService';
import { AvatarColor, CircleType } from '../types/family';

interface CreateCircleModalProps {
  open: boolean;
  initialMode?: 'create' | 'join';
  user: User;
  defaultDisplayName: string;
  onClose: () => void;
  onCircleCreated: (circleId: string, circleName: string) => void;
}

const CIRCLE_MODES: {
  id: CircleType;
  label: string;
  hint: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'friends',
    label: 'Friends',
    hint: 'Plans, hangouts, live check-ins & splits',
    placeholder: 'e.g. Weekend Crew',
    icon: Users,
  },
  {
    id: 'family',
    label: 'Family',
    hint: 'Household dates, meals, chores & cards',
    placeholder: 'e.g. The Joshi Household',
    icon: Home,
  },
  {
    id: 'solo',
    label: 'Solo',
    hint: 'Extra personal space, notes & budget',
    placeholder: 'e.g. Side Project Space',
    icon: UserIcon,
  },
];

const AVATAR_COLORS: { id: AvatarColor; label: string; swatch: string }[] = [
  { id: 'cyan', label: 'Blue', swatch: 'bg-[#0066CC]' },
  { id: 'teal', label: 'Teal', swatch: 'bg-teal-600' },
  { id: 'sky', label: 'Sky', swatch: 'bg-sky-600' },
  { id: 'indigo', label: 'Indigo', swatch: 'bg-indigo-600' },
  { id: 'slate', label: 'Slate', swatch: 'bg-slate-600' },
];

export const CreateCircleModal: React.FC<CreateCircleModalProps> = ({
  open,
  initialMode = 'create',
  user,
  defaultDisplayName,
  onClose,
  onCircleCreated,
}) => {
  const [mode, setMode] = useState<'create' | 'join'>(initialMode);
  const [circleType, setCircleType] = useState<CircleType>('friends');
  const [circleName, setCircleName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [displayName, setDisplayName] = useState(
    defaultDisplayName || user.displayName?.split(' ')[0] || ''
  );
  const [avatarColor, setAvatarColor] = useState<AvatarColor>('cyan');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (open) {
      setMode(initialMode);
      setErrorMsg('');
      if (!displayName) {
        setDisplayName(defaultDisplayName || user.displayName?.split(' ')[0] || '');
      }
    }
  }, [open, initialMode, defaultDisplayName, user.displayName, displayName]);

  const selectedMeta = CIRCLE_MODES.find((c) => c.id === circleType)!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!displayName.trim()) {
      setErrorMsg('Please enter your name for this circle.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'create') {
        const fallbackName =
          circleType === 'solo'
            ? `${displayName.trim()}'s Space`
            : circleType === 'friends'
              ? 'Friends Circle'
              : 'Family Circle';
        const finalName = circleName.trim() || fallbackName;
        const circleId = await createFamilyWorkspace({
          user,
          familyName: finalName,
          circleType,
          displayName,
          birthday: '',
          avatarColor,
        });
        setCircleName('');
        onCircleCreated(circleId, finalName);
        onClose();
      } else {
        const res = await joinFamilyByInviteCode({
          user,
          inviteCode,
          displayName,
          birthday: '',
          avatarColor,
        });
        if (!res.ok) {
          setErrorMsg(res.reason);
          setSubmitting(false);
          return;
        }
        setInviteCode('');
        onCircleCreated(res.familyId, 'Circle');
        onClose();
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save circle. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-black/35 dark:bg-black/65 backdrop-blur-xs flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label="Create or join a circle"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
            className="w-full max-w-[430px] liquid-glass squircle-sheet border-x-0 border-b-0 max-h-[88dvh] flex flex-col overflow-hidden"
          >
            <div className="w-10 h-1.5 bg-[#1D1D1F]/15 dark:bg-white/20 squircle-mini mx-auto mt-3 shrink-0" />

            <div className="px-5 py-3.5 border-b border-[#E6E6E4] dark:border-[#2C2C30] flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Add a Circle
                </h2>
                <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                  Switch between circles anytime from the top bar
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] squircle-icon hover:bg-[#F2F2F0] dark:hover:bg-[#2C2C30] text-[#6E6E73] dark:text-[#98989D] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 pb-safe">
              <div className="grid grid-cols-2 gap-1.5 p-1 liquid-glass-subtle squircle-control">
                <button
                  type="button"
                  onClick={() => {
                    setMode('create');
                    setErrorMsg('');
                  }}
                  className={`min-h-[42px] squircle-icon text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    mode === 'create'
                      ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                      : 'text-[#6E6E73] dark:text-[#98989D]'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Create Circle</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('join');
                    setErrorMsg('');
                  }}
                  className={`min-h-[42px] squircle-icon text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                    mode === 'join'
                      ? 'bg-white dark:bg-[#1C1C1F] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                      : 'text-[#6E6E73] dark:text-[#98989D]'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Join with Code</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'create' ? (
                  <>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
                        Circle Type
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {CIRCLE_MODES.map((item) => {
                          const Icon = item.icon;
                          const active = circleType === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setCircleType(item.id)}
                              className={`p-2.5 squircle-control text-left border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#0066CC]/10 dark:bg-[#0A84FF]/15 border-[#0066CC] dark:border-[#0A84FF] text-[#0066CC] dark:text-[#0A84FF]'
                                  : 'bg-[#F2F2F0] dark:bg-[#1C1D21] border-[#E6E6E4] dark:border-[#26272C] text-[#1D1D1F] dark:text-[#F5F5F7]'
                              }`}
                            >
                              <Icon className="w-4 h-4 mb-1.5" />
                              <p className="text-xs font-semibold leading-tight">{item.label}</p>
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">
                        {selectedMeta.hint}
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mb-1.5">
                        Circle Name
                      </label>
                      <input
                        type="text"
                        value={circleName}
                        onChange={(e) => setCircleName(e.target.value)}
                        placeholder={selectedMeta.placeholder}
                        maxLength={80}
                        required
                        className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mb-1.5">
                      Invite Code
                    </label>
                    <input
                      type="text"
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="e.g. CIR7F29A"
                      maxLength={16}
                      required
                      className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm font-mono tracking-wider"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mb-1.5">
                    Your Name in this Circle
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Ishaan"
                    maxLength={80}
                    required
                    className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mb-2">
                    Avatar Accent
                  </label>
                  <div className="flex items-center gap-3">
                    {AVATAR_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        aria-label={c.label}
                        onClick={() => setAvatarColor(c.id)}
                        className={`w-10 h-10 squircle-icon flex items-center justify-center transition-transform cursor-pointer ${
                          avatarColor === c.id
                            ? 'ring-2 ring-offset-2 ring-[#0066CC] dark:ring-[#0A84FF] scale-105'
                            : 'opacity-75'
                        }`}
                      >
                        <span className={`w-7 h-7 squircle-icon ${c.swatch}`} />
                      </button>
                    ))}
                  </div>
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 squircle-icon px-3.5 py-2.5"
                  >
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] px-5 py-3 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 tap-feedback cursor-pointer"
                >
                  <span>
                    {submitting
                      ? 'Saving...'
                      : mode === 'create'
                        ? `Create ${selectedMeta.label} Circle`
                        : 'Join Circle'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
