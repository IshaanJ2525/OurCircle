import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { signOutAndUnregister } from '../lib/push';
import { ArrowRight, Home, KeyRound, User as UserIcon, Users } from 'lucide-react';
import { auth } from '../lib/firebase';
import { createFamilyWorkspace, joinFamilyByInviteCode } from '../lib/familyService';
import { AvatarColor, CircleType } from '../types/family';
import { BrandLogo } from './BrandLogo';

interface FamilyOnboardingProps {
  user: User;
  onJoined: (familyId: string) => void;
}

const CIRCLE_MODES: {
  id: CircleType;
  label: string;
  hint: string;
  placeholder: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'solo',
    label: 'Solo',
    hint: 'Personal planner, notes & budget',
    placeholder: 'e.g. My Space',
    icon: UserIcon,
  },
  {
    id: 'friends',
    label: 'Friends',
    hint: 'Plans, check-ins & splits',
    placeholder: 'e.g. Weekend Crew',
    icon: Users,
  },
  {
    id: 'family',
    label: 'Family',
    hint: 'Household dates, chores & cards',
    placeholder: 'e.g. The Joshi Household',
    icon: Home,
  },
];

const AVATAR_COLORS: { id: AvatarColor; label: string; swatch: string }[] = [
  { id: 'cyan', label: 'Blue', swatch: 'bg-[#0066CC]' },
  { id: 'teal', label: 'Teal', swatch: 'bg-teal-600' },
  { id: 'sky', label: 'Sky', swatch: 'bg-sky-600' },
  { id: 'indigo', label: 'Indigo', swatch: 'bg-indigo-600' },
  { id: 'slate', label: 'Slate', swatch: 'bg-slate-600' },
];

export const FamilyOnboarding: React.FC<FamilyOnboardingProps> = ({ user, onJoined }) => {
  const [mode, setMode] = useState<'create' | 'join'>('create');
  const [circleType, setCircleType] = useState<CircleType>('family');
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [displayName, setDisplayName] = useState(user.displayName?.split(' ')[0] || '');
  const [birthday, setBirthday] = useState('');
  const [avatarColor, setAvatarColor] = useState<AvatarColor>('cyan');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedCircleMeta = CIRCLE_MODES.find((c) => c.id === circleType)!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!displayName.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'create') {
        const defaultName =
          circleType === 'solo'
            ? `${displayName.trim()}'s Space`
            : circleType === 'friends'
              ? 'Our Circle'
              : '';
        const finalName = familyName.trim() || defaultName;
        if (!finalName) {
          setErrorMsg('Please give your circle a name.');
          setSubmitting(false);
          return;
        }
        const famId = await createFamilyWorkspace({
          user,
          familyName: finalName,
          circleType,
          displayName,
          birthday,
          avatarColor,
        });
        onJoined(famId);
      } else {
        const res = await joinFamilyByInviteCode({
          user,
          inviteCode,
          displayName,
          birthday,
          avatarColor,
        });
        if (!res.ok) {
          setErrorMsg(res.reason);
          setSubmitting(false);
          return;
        }
        onJoined(res.familyId);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to continue. Please try again.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh w-full max-w-[430px] mx-auto app-canvas md:border-x md:border-[#E6E6E4] dark:md:border-[#26272C] flex flex-col px-5 py-5">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="sm" />
          <span className="font-display font-semibold text-base text-[#1D1D1F] dark:text-[#F5F5F7]">
            OurCircle
          </span>
        </div>
        <button
          type="button"
          onClick={() => void signOutAndUnregister()}
          className="min-h-[44px] px-3 text-xs font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
        >
          Sign out
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center py-6">
        <div className="w-full bento-card squircle-card p-5 space-y-5">
          <div className="space-y-1">
            <h1 className="font-display text-xl font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Set up your circle
            </h1>
            <p className="text-xs text-[#6E6E73] dark:text-[#98989D] truncate">
              Signed in as {user.email}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 p-1 liquid-glass-subtle squircle-control">
            <button
              type="button"
              onClick={() => {
                setMode('create');
                setErrorMsg('');
              }}
              className={`min-h-[44px] squircle-icon text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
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
              className={`min-h-[44px] squircle-icon text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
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
                    Who is this for?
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
                    {selectedCircleMeta.hint}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mb-1.5">
                    {circleType === 'solo' ? 'Space Name (Optional)' : 'Circle Name'}
                  </label>
                  <input
                    type="text"
                    value={familyName}
                    onChange={(e) => setFamilyName(e.target.value)}
                    placeholder={selectedCircleMeta.placeholder}
                    maxLength={80}
                    required={circleType !== 'solo'}
                    className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
                  />
                </div>
              </>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mb-1.5">
                  Circle Invite Code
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
                Your Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={circleType === 'family' ? 'e.g. Mom, Dad, Ishaan' : 'e.g. Ishaan'}
                maxLength={80}
                required
                className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mb-1.5">
                Birthday (Optional)
              </label>
              <input
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 squircle-control input-surface text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] mb-2">
                Profile Accent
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
                  ? 'Setting up...'
                  : mode === 'create'
                    ? circleType === 'solo'
                      ? 'Start Personal Space'
                      : `Create ${selectedCircleMeta.label} Circle`
                    : 'Join Circle'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
