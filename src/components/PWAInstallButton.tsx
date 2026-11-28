import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWA';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({
  variant = 'full',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'compact'
            ? 'min-h-[38px] px-3.5 liquid-glass-pill text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-medium flex items-center gap-1.5 tap-feedback cursor-pointer'
            : 'w-full min-h-[44px] px-4 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-xs font-medium flex items-center justify-center gap-2 tap-feedback cursor-pointer'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="whitespace-nowrap">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            variant === 'compact'
              ? 'min-h-[38px] px-3.5 liquid-glass-pill text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-medium flex items-center gap-1.5 tap-feedback cursor-pointer'
              : 'w-full min-h-[44px] px-4 squircle-control liquid-glass-subtle text-[#1D1D1F] dark:text-[#F5F5F7] text-xs font-medium flex items-center justify-center gap-2 tap-feedback cursor-pointer'
          }
        >
          <Share className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">Add to Home Screen</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[60] bg-black/40 dark:bg-black/70 backdrop-blur-sm flex items-end justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Install OurCircle on iPhone"
          >
            <div className="w-full max-w-[400px] liquid-glass squircle-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Install OurCircle on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="min-h-[40px] min-w-[40px] squircle-icon hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center text-[#6E6E73] dark:text-[#98989D] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[#6E6E73] dark:text-[#98989D] space-y-2 list-decimal list-inside">
                <li>
                  Tap the <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">Share</strong> button in Safari&apos;s bottom bar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">Add to Home Screen</strong>.
                </li>
                <li>
                  Open OurCircle anytime from your home screen, online or offline.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-sm font-medium tap-feedback cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
