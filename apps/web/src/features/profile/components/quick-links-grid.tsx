'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ExternalLinkIcon, LockIcon } from '@ff/ui';
import { toast } from 'sonner';

import { LogoutConfirmationModal } from '@/features/auth/components/logout-confirmation-modal';
import { useAuthStore } from '@/store/auth-store';

import { quickLinks } from '../data/profile';

export function QuickLinksGrid() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      setShowLogoutModal(false);
      router.replace('/');
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout');
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Only render logout when authenticated; never show login link under settings for guests
  const linksToDisplay = quickLinks.filter((link) => {
    if ('action' in link && link.action === 'logout' && !user) {
      return false;
    }
    return true;
  });

  return (
    <div className="mx-auto mt-6 grid max-w-7xl grid-cols-1 px-0 sm:grid-cols-2 sm:gap-5 sm:px-4 md:px-8 lg:grid-cols-5">
      {linksToDisplay.map((link) => {
        const isLogoutLink = 'action' in link && link.action === 'logout';
        const isPartnerLink = link.href === '/account/earn';
        const Icon = link.icon;
        const needsLogin = Boolean(link.requiresAuth && !user);
        const destinationHref = needsLogin
          ? `/login?redirect=${encodeURIComponent(link.href || '/account')}`
          : link.href || '#';

        const content = (
          <>
            {isPartnerLink && (
              <div
                aria-hidden="true"
                className="ff-money-shine-mask pointer-events-none absolute inset-0 z-0 flex items-center justify-around gap-3 overflow-hidden px-3 text-black/70 select-none dark:text-white/75"
              >
                {Array.from({ length: 4 }).map((_, i) => (
                  <svg
                    key={i}
                    viewBox="0 0 120 60"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className={`h-14 w-auto shrink-0 sm:h-16 ${
                      i >= 2 ? 'hidden sm:block' : ''
                    } ${i % 2 === 0 ? '-rotate-12 -translate-y-1' : 'rotate-12 translate-y-2'}`}
                  >
                    {/* Outer banknote body */}
                    <rect
                      x="2"
                      y="2"
                      width="116"
                      height="56"
                      rx="4"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      fill="currentColor"
                      fillOpacity="0.06"
                    />
                    {/* Inner ornate security frame */}
                    <rect
                      x="7"
                      y="7"
                      width="106"
                      height="46"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeDasharray="3 2"
                      opacity="0.7"
                    />
                    {/* Corner brackets & denomination lines */}
                    <path
                      d="M13 18h14M13 23h9M93 37h14M98 42h9"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      opacity="0.8"
                    />
                    {/* Subtle security thread */}
                    <line
                      x1="38"
                      y1="7"
                      x2="38"
                      y2="53"
                      stroke="currentColor"
                      strokeWidth="1"
                      strokeDasharray="4 3"
                      opacity="0.45"
                    />
                    {/* Center oval medallion */}
                    <ellipse
                      cx="64"
                      cy="30"
                      rx="18"
                      ry="20"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      fill="currentColor"
                      fillOpacity="0.08"
                    />
                    {/* Crisp Rupee (₹) symbol */}
                    <text
                      x="64"
                      y="38"
                      textAnchor="middle"
                      fill="currentColor"
                      fontSize="24"
                      fontWeight="900"
                      fontFamily="system-ui, sans-serif"
                    >
                      ₹
                    </text>
                    {/* Small corner ₹ marks */}
                    <text
                      x="16"
                      y="46"
                      fill="currentColor"
                      fontSize="11"
                      fontWeight="800"
                      fontFamily="system-ui, sans-serif"
                      opacity="0.8"
                    >
                      ₹
                    </text>
                    <text
                      x="104"
                      y="21"
                      textAnchor="end"
                      fill="currentColor"
                      fontSize="11"
                      fontWeight="800"
                      fontFamily="system-ui, sans-serif"
                      opacity="0.8"
                    >
                      ₹
                    </text>
                  </svg>
                ))}
              </div>
            )}

            {/* Icon Container - Uses semantic background-muted or luxury gold for FF Partners */}
            <div
              className={
                isPartnerLink
                  ? 'rounded-border relative z-10 flex h-12 w-12 shrink-0 items-center justify-center border border-[#d4a238]/50 bg-[#d4a238]/10 text-[#f5d68a] shadow-sm transition-all duration-500 group-hover:rotate-6 sm:mb-6 sm:h-16 sm:w-16'
                  : 'border-border group-hover:bg-foreground group-hover:text-background rounded-border relative flex h-12 w-12 shrink-0 items-center justify-center border shadow-sm transition-all duration-500 group-hover:rotate-6 sm:mb-6 sm:h-16 sm:w-16'
              }
            >
              <Icon size={24} />
            </div>

            {/* Content Area */}
            <div className="relative z-10 flex-1 sm:flex-none">
              <h3
                className={
                  isPartnerLink
                    ? 'ff-gold-text-gloss text-lg font-black tracking-tighter uppercase sm:text-xl'
                    : 'text-foreground text-lg tracking-tighter uppercase sm:text-xl sm:font-bold'
                }
              >
                {link.label}
              </h3>
              <p
                className={
                  isPartnerLink
                    ? 'mt-2 hidden text-xs leading-relaxed font-semibold tracking-widest text-[#f5d68a]/80 uppercase opacity-90 transition-opacity duration-500 group-hover:opacity-100 sm:block'
                    : 'text-foreground mt-2 hidden text-xs leading-relaxed font-medium tracking-widest uppercase opacity-0 transition-opacity duration-500 group-hover:opacity-100 sm:block'
                }
              >
                {link.description}
              </p>
            </div>

            {/* Visual indicator: Earn pill inline before arrow on mobile (top-left on desktop), plus Lock/Arrow */}
            {isPartnerLink && (
              <span className="relative z-10 shrink-0 rounded-full border border-[#d4a238]/50 bg-[#d4a238]/15 px-2.5 py-0.5 text-[8px] font-black tracking-[0.2em] text-[#f5d68a] uppercase sm:absolute sm:top-4 sm:left-4">
                Earn
              </span>
            )}
            <div
              className={
                isPartnerLink
                  ? 'relative z-10 text-[#f5d68a]/70 transition-colors group-hover:text-[#fff2c6] sm:absolute sm:top-5 sm:right-5'
                  : 'text-foreground-subtle group-hover:text-foreground transition-colors sm:absolute sm:top-5 sm:right-5'
              }
            >
              {needsLogin ? (
                <LockIcon
                  className="opacity-60 transition-opacity group-hover:opacity-100"
                  size={14}
                />
              ) : (
                <ExternalLinkIcon
                  className="opacity-60 transition-opacity group-hover:opacity-100"
                  size={14}
                />
              )}
            </div>
          </>
        );

        const className = isPartnerLink
          ? 'ff-gold-bg-gloss sm:rounded-border group relative flex items-center gap-6 border-b p-4 text-white transition-all duration-500 sm:flex-col sm:items-center sm:border sm:p-6 sm:text-center sm:hover:-translate-y-2 sm:hover:shadow-2xl'
          : 'bg-background border-border sm:bg-background-muted/30 hover:bg-background sm:hover:shadow-foreground/5 sm:hover:border-foreground/20 sm:rounded-border group relative flex items-center gap-6 border-b p-4 transition-all duration-500 sm:flex-col sm:items-center sm:border sm:p-6 sm:text-center sm:hover:-translate-y-2 sm:hover:shadow-2xl';

        if (isLogoutLink) {
          return (
            <button
              key={link.label}
              type="button"
              onClick={() => {
                setShowLogoutModal(true);
              }}
              className={className}
            >
              {content}
            </button>
          );
        }

        return (
          <Link key={link.label} href={destinationHref} className={className}>
            {content}
          </Link>
        );
      })}

      <LogoutConfirmationModal
        isOpen={showLogoutModal}
        onClose={() => {
          setShowLogoutModal(false);
        }}
        onConfirm={handleLogout}
        isLoading={isLoggingOut}
      />
    </div>
  );
}
