import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  CalendarHeart,
  Check,
  CheckSquare,
  ChevronDown,
  CreditCard,
  Home,
  MapPin,
  MessageCircle,
  NotebookPen,
  Plus,
  User,
  Users,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface WalkthroughModalProps {
  open: boolean;
  onFinish: () => void;
  onCreateCircle?: () => void;
}

interface WalkthroughStep {
  id: string;
  title: string;
  description: string;
  renderPreview: () => React.ReactNode;
}

const STEPS: WalkthroughStep[] = [
  {
    id: 'solo',
    title: 'Your space starts Solo',
    description:
      'Jump straight in without setup friction. Use OurCircle privately for your own schedule, tasks, notes, and card limits — or add groups anytime.',
    renderPreview: () => (
      <div className="bento-card squircle-tile p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 squircle-icon bg-[#0066CC]/10 dark:bg-[#0A84FF]/15 text-[#0066CC] dark:text-[#0A84FF] flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">My Space</p>
              <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">Solo · Private</p>
            </div>
          </div>
          <span className="text-xs font-medium text-[#0066CC] dark:text-[#0A84FF]">Active</span>
        </div>
        <div className="h-px bg-[#E6E6E4] dark:bg-[#26272C]" />
        <div className="flex items-center justify-between text-xs text-[#6E6E73] dark:text-[#98989D]">
          <span>Add Friends or Family anytime</span>
          <span className="inline-flex items-center gap-1 font-medium text-[#0066CC] dark:text-[#0A84FF]">
            <Plus className="w-3.5 h-3.5" />
            Create Circle
          </span>
        </div>
      </div>
    ),
  },
  {
    id: 'switcher',
    title: 'Switch circles from the top',
    description:
      'Tap your circle name in the top bar like switching profiles. Choosing Friends, Family, or Solo loads that group’s items and adapts the UI.',
    renderPreview: () => (
      <div className="bento-card squircle-tile p-3 space-y-2">
        <div className="flex items-center justify-between px-2 py-1.5 squircle-icon bg-[#F2F2F0] dark:bg-[#1E1F24]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            <BrandLogo size="sm" />
            <span>Switch Circle</span>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
        </div>
        <div className="divide-y divide-[#E6E6E4] dark:divide-[#26272C]">
          {[
            { name: 'My Space', sub: 'Solo', Icon: User, active: true },
            { name: 'Weekend Crew', sub: 'Friends', Icon: Users, active: false },
            { name: 'Joshi Household', sub: 'Family', Icon: Home, active: false },
          ].map((row) => (
            <div key={row.name} className="py-2 px-1 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <row.Icon className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />
                <div>
                  <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {row.name}
                  </p>
                  <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">{row.sub}</p>
                </div>
              </div>
              {row.active && <Check className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />}
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    id: 'schedule',
    title: 'Check-ins, dates & meals',
    description:
      'Share where you are with one-tap ETAs, keep birthdays and hangouts on the calendar, and plan breakfast, lunch, or dinner.',
    renderPreview: () => (
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bento-card squircle-tile p-3 space-y-2">
          <MapPin className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />
          <div>
            <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Check In</p>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">On My Way · 10m</p>
          </div>
        </div>
        <div className="bento-card squircle-tile p-3 space-y-2">
          <CalendarHeart className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <div>
            <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Dates & Meals</p>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">Birthdays & dinner</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'lists',
    title: 'Live lists & reminders',
    description:
      'Sync grocery runs in real time and assign tasks or personal reminders with instant push nudges.',
    renderPreview: () => (
      <div className="bento-card squircle-tile p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-[#0066CC] dark:text-[#0A84FF]" />
            <span className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Pick up oat milk
            </span>
          </div>
          <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">Dairy</span>
        </div>
        <div className="h-px bg-[#E6E6E4] dark:bg-[#26272C]" />
        <div className="flex items-center justify-between">
          <span className="text-xs text-[#6E6E73] dark:text-[#98989D]">Pay utility bill</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0066CC] dark:text-[#0A84FF]">
            <BellRing className="w-3.5 h-3.5" />
            Remind
          </span>
        </div>
      </div>
    ),
  },
  {
    id: 'notes-cards',
    title: 'Notes, Chat & Cards',
    description:
      'Use Private Notes in Solo or Group Chat in circles, and track credit limits, due dates, and category spending cleanly.',
    renderPreview: () => (
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bento-card squircle-tile p-3 space-y-2">
          <div className="flex items-center gap-1.5 text-[#0066CC] dark:text-[#0A84FF]">
            <NotebookPen className="w-4 h-4" />
            <MessageCircle className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Notes or Chat</p>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">Adapts per circle</p>
          </div>
        </div>
        <div className="bento-card squircle-tile p-3 space-y-2">
          <CreditCard className="w-4 h-4 text-[#0F766E] dark:text-[#2DD4BF]" />
          <div>
            <p className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Cards & Spend</p>
            <p className="text-[11px] text-[#6E6E73] dark:text-[#98989D]">Limits & splits</p>
          </div>
        </div>
      </div>
    ),
  },
];

export const WalkthroughModal: React.FC<WalkthroughModalProps> = ({
  open,
  onFinish,
  onCreateCircle,
}) => {
  const [stepIdx, setStepIdx] = useState(0);

  React.useEffect(() => {
    if (open) setStepIdx(0);
  }, [open]);

  const step = STEPS[stepIdx];
  const isLast = stepIdx === STEPS.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-black/40 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="OurCircle feature walkthrough"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.24 }}
            className="w-full max-w-[390px] bento-card squircle-card p-5 space-y-5"
          >
            {/* Progress + Skip */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 flex-1">
                {STEPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Go to step ${idx + 1}`}
                    onClick={() => setStepIdx(idx)}
                    className={`h-1.5 flex-1 squircle-mini transition-colors cursor-pointer ${
                      idx <= stepIdx
                        ? 'bg-[#0066CC] dark:bg-[#0071E3]'
                        : 'bg-[#E6E6E4] dark:bg-[#26272C]'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={onFinish}
                className="min-h-[36px] px-2.5 squircle-icon text-xs font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] shrink-0 cursor-pointer"
              >
                Skip
              </button>
            </div>

            {/* Step Content */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -8 }}
                transition={{ duration: 0.16 }}
                className="space-y-4"
              >
                <div className="bg-[#F7F7F5] dark:bg-[#0B0C0E] border border-[#E6E6E4] dark:border-[#26272C] squircle-tile p-3.5">
                  {step.renderPreview()}
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono text-[#6E6E73] dark:text-[#98989D]">
                    {stepIdx + 1} / {STEPS.length}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
                    {step.title}
                  </h2>
                  <p className="text-xs text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Footer Actions */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                {stepIdx > 0 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="min-h-[44px] px-4 squircle-control liquid-glass-subtle text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-1.5 tap-feedback cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onFinish}
                    className="min-h-[44px] px-4 squircle-control liquid-glass-subtle text-xs font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] tap-feedback cursor-pointer"
                  >
                    Skip tour
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (isLast) {
                      onFinish();
                    } else {
                      setStepIdx((i) => Math.min(STEPS.length - 1, i + 1));
                    }
                  }}
                  className="flex-1 min-h-[44px] px-4 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-semibold flex items-center justify-center gap-1.5 tap-feedback cursor-pointer"
                >
                  <span>{isLast ? 'Get Started' : 'Next'}</span>
                  {!isLast && <ArrowRight className="w-3.5 h-3.5" />}
                </button>
              </div>

              {isLast && onCreateCircle && (
                <button
                  type="button"
                  onClick={() => {
                    onFinish();
                    onCreateCircle();
                  }}
                  className="w-full min-h-[40px] squircle-control text-xs font-medium text-[#0066CC] dark:text-[#0A84FF] hover:bg-[#0066CC]/8 dark:hover:bg-[#0A84FF]/12 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create a Friends or Family Circle Now</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
