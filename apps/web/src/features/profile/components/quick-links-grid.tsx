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
            {/* Icon Container - consistent across all tiles, subtle gold icon on FF Partner */}
            <div
              className={`border-border group-hover:bg-foreground group-hover:text-background rounded-border relative flex h-12 w-12 shrink-0 items-center justify-center border shadow-sm transition-all duration-500 group-hover:rotate-6 sm:mb-6 sm:h-16 sm:w-16 ${
                isPartnerLink ? 'text-[#b8860b] dark:text-[#f5d68a]' : ''
              }`}
            >
              <Icon size={24} />
            </div>

            {/* Content Area */}
            <div className="relative z-10 flex-1 sm:flex-none">
              <h3 className="text-foreground text-lg tracking-tighter uppercase sm:text-xl sm:font-bold">
                {isPartnerLink ? (
                  <>
                    FF{' '}
                    <span className="ff-gold-text-gloss font-black">
                      Partner
                    </span>
                  </>
                ) : (
                  link.label
                )}
              </h3>
              <p className="text-foreground mt-2 hidden text-xs leading-relaxed font-medium tracking-widest uppercase opacity-0 transition-opacity duration-500 group-hover:opacity-100 sm:block">
                {link.description}
              </p>
            </div>

            {/* Clean Earn badge pill only on FF Partner tile */}
            {isPartnerLink && (
              <span className="border-border bg-foreground/5 text-foreground relative z-10 shrink-0 rounded-full border px-2.5 py-0.5 text-[8px] font-black tracking-[0.2em] uppercase sm:absolute sm:top-4 sm:left-4">
                Earn
              </span>
            )}
            <div className="text-foreground-subtle group-hover:text-foreground transition-colors sm:absolute sm:top-5 sm:right-5">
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

        const className =
          'bg-background border-border sm:bg-background-muted/30 hover:bg-background sm:hover:shadow-foreground/5 sm:hover:border-foreground/20 sm:rounded-border group relative flex items-center gap-6 border-b p-4 transition-all duration-500 sm:flex-col sm:items-center sm:border sm:p-6 sm:text-center sm:hover:-translate-y-2 sm:hover:shadow-2xl';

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
