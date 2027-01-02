'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';

import {
  AppleLogoIcon,
  CloseIcon,
  DownloadIcon,
  DownloadIconIOS,
  LockIcon,
  ShareIcon,
  ShieldIcon,
  ZapIcon,
} from '@ff/ui';
import { AnimatePresence, motion, type Variants } from 'motion/react';

import { Iphone } from '@/components/ui/magicUi/iphone';

// --- Types ---

/**
 * The BeforeInstallPromptEvent is an experimental browser API.
 * We define it here to avoid 'any' and fix unsafe member access errors.
 */
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

// Augment the global Navigator type for iOS-specific standalone checks
declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

const FEATURES = [
  {
    icon: DownloadIcon,
    title: 'Fast Download',
    desc: 'Optimized assets for quick installs.',
  },
  {
    icon: ZapIcon,
    title: 'Zero Latency',
    desc: 'Instant loads and checkout.',
  },
  {
    icon: ShieldIcon,
    title: 'Privacy & Security',
    desc: 'No app store. No tracking.',
  },
  {
    icon: LockIcon,
    title: 'Encrypted & Verified',
    desc: 'Trusted by thousands.',
  },
];

/* ---------------- PWA Hook ---------------- */

function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  // FIX: Lazy initial state calculation.
  // This avoids calling setState inside useEffect, preventing cascading renders.
  const [isIOS] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    const ua = window.navigator.userAgent.toLowerCase();
    const isIPadPro = ua.includes('macintosh') && navigator.maxTouchPoints > 1;
    return /iphone|ipad|ipod/.test(ua) || isIPadPro;
  });

  useEffect(() => {
    // Detect if already installed / running in standalone mode
    const checkInstalledStatus = () => {
      const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;

      return isStandalone;
    };

    setIsInstalled(checkInstalledStatus());

    if (typeof navigator !== 'undefined' && 'getInstalledRelatedApps' in navigator) {
      (navigator as unknown as { getInstalledRelatedApps: () => Promise<unknown[]> })
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps)) {
            setIsInstalled(apps.length > 0 || checkInstalledStatus());
          }
        })
        .catch(() => null);
    }

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      setIsInstalled(e.matches);
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleMediaChange);
    }

    const beforeInstallHandler = (e: Event) => {
      // Prevent the mini-infobar from appearing on mobile if not already prevented
      if (!e.defaultPrevented) {
        e.preventDefault();
      }
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const installedHandler = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', beforeInstallHandler);
    window.addEventListener('appinstalled', installedHandler);

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleMediaChange);
      }
      window.removeEventListener('beforeinstallprompt', beforeInstallHandler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, []);

  const install = useCallback(async () => {
    if (isInstalled) {
      window.location.href = '/';
      return;
    }

    // Android / Chrome / Edge flow
    if (deferredPrompt) {
      void deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setIsInstalled(true);
      }
      return;
    }

    // Browser / iOS fallback instructions
    setShowInstructions(true);
  }, [deferredPrompt, isInstalled]);

  return {
    isInstalled,
    install,
    showInstructions,
    setShowInstructions,
    isIOS,
  };
}

/* ---------------- Animations ---------------- */

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.1 },
  },
};

const fadeInUp: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

/* ---------------- Component ---------------- */

export default function PWAInstallSection() {
  const { isInstalled, install, showInstructions, setShowInstructions, isIOS } = usePWAInstall();

  // If the app is already installed, we don't need to show the installation prompt.
  if (isInstalled) {
    return null;
  }

  return (
    <section className="bg-background text-foreground relative w-full overflow-hidden py-16 sm:py-20">
      <div className="container mx-auto flex flex-col items-center gap-16 px-6 md:flex-row md:gap-24 md:px-12">
        {/* Visual: Phone Mockup */}
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="flex w-full justify-center md:w-1/2"
        >
          <Iphone
            className="w-[min(280px,calc(80vh*433/927))] drop-shadow-2xl transition-all sm:w-[min(320px,calc(80vh*433/927))] md:w-[min(350px,calc(80vh*433/927))] lg:w-[min(380px,calc(80vh*433/927))] xl:w-[min(400px,calc(80vh*433/927))]"
            src="https://pub-e317eed21d2a444d893320e08f2a283d.r2.dev/site/ff-app-view.webp"
          />
        </motion.div>

        {/* Content: Copy & Actions */}
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex w-full flex-col gap-6 md:w-1/2"
        >
          <motion.span
            variants={fadeInUp}
            className="border-border text-foreground rounded-sm flex w-fit items-center justify-center border px-4 py-1 text-[10px] font-bold tracking-widest uppercase"
          >
            <span className="flex items-center">
              <DownloadIcon className="mr-2 text-xl" /> Install our Web App
            </span>
          </motion.span>

          <motion.h2
            variants={fadeInUp}
            className="text-foreground font-goldman text-4xl font-bold md:text-5xl"
          >
            Your Daily Drop <br />
            <span className="text-zinc-600 dark:text-zinc-300">On Your Homescreen.</span>
          </motion.h2>

          <motion.p
            variants={fadeInUp}
            className="max-w-md text-sm text-zinc-700 dark:text-zinc-300"
          >
            Native-app experience. Faster loads, offline access, instant notifications and exclusive
            drops.
          </motion.p>

          {/* Features Grid */}
          <motion.div variants={fadeInUp} className="grid gap-4">
            {FEATURES.map(({ icon: Icon, title, desc }, i) => (
              <div key={i} className="text-foreground flex gap-3">
                <div className="border-border rounded-border flex h-10 w-10 shrink-0 items-center justify-center border">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold uppercase">{title}</h3>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300">{desc}</p>
                </div>
              </div>
            ))}
          </motion.div>

          {/* Install CTA Container */}
          <motion.div variants={fadeInUp} className="max-w-sm">
            <AnimatePresence>
              {showInstructions && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="rounded-border relative mb-4 border p-4 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowInstructions(false);
                    }}
                    className="absolute top-2 right-2 p-1 hover:opacity-70"
                    aria-label="Close instructions"
                  >
                    <CloseIcon className="h-4 w-4" />
                  </button>

                  {isIOS ? (
                    <>
                      <h5 className="mb-2 flex items-center gap-2 font-bold">
                        <AppleLogoIcon className="h-4 w-4" />
                        iOS Installation
                      </h5>

                      <ol className="list-decimal space-y-1 pl-4 text-xs">
                        <li>
                          Tap <ShareIcon className="inline h-3 w-3" /> Share in Safari
                        </li>
                        <li>Select "Add to Home Screen"</li>
                        <li>Tap "Add" in the top right</li>
                      </ol>
                    </>
                  ) : (
                    <>
                      <h5 className="mb-2 flex items-center gap-2 font-bold">
                        <DownloadIcon className="h-4 w-4" />
                        Install Fashion Friday
                      </h5>

                      <ol className="list-decimal space-y-1 pl-4 text-xs">
                        <li>Look for the install icon (⊕ or ⬇) in your address bar</li>
                        <li>Or tap the browser menu (⋮ / ⋯)</li>
                        <li>Select "Install App" or "Add to Home screen"</li>
                      </ol>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="group relative inline-flex w-full">
              <span
                aria-hidden="true"
                className="rounded-border pointer-events-none absolute inset-0 translate-x-1 translate-y-1 -skew-x-[12deg] border border-black/80 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:translate-y-1.5 dark:border-white/80"
              />
              <button
                type="button"
                onClick={() => {
                  void install();
                }}
                className="rounded-border relative z-10 flex w-full -skew-x-[12deg] items-stretch justify-between overflow-hidden border border-zinc-800 bg-black shadow-lg transition-all hover:border-zinc-600 active:scale-[0.98] dark:border-zinc-300 dark:bg-white dark:hover:border-zinc-100"
              >
                <span className="flex skew-x-[12deg] items-center px-5 py-3 text-white dark:text-black">
                  <Image
                    src="/images/logos/ff-app-white-icon.png"
                    alt="FF App Icon"
                    width={28}
                    height={28}
                    className="mr-3 invert-0 dark:invert-100"
                  />
                  <span className="font-goldman text-xs font-normal tracking-widest uppercase sm:text-sm">
                    Fashion Friday
                  </span>
                </span>
                <span className="flex shrink-0 items-center justify-center self-stretch bg-white px-5 text-black transition-colors group-hover:bg-zinc-200 dark:bg-black dark:text-white dark:group-hover:bg-zinc-800">
                  <span className="sm:text-;g flex skew-x-[12deg] items-center gap-2 text-xl font-black tracking-widest uppercase">
                    <DownloadIconIOS />
                  </span>
                </span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
