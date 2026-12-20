'use client';

import * as React from 'react';
import {
  ThemeProvider as NextThemesProvider,
  type ThemeProviderProps,
  useTheme,
} from 'next-themes';

export function updateStatusThemeColor(isDark: boolean) {
  if (typeof document === 'undefined') {
    return;
  }
  const color = isDark ? '#000000' : '#ffffff';

  // 1. Force root elements' inline background & colorScheme so iOS Safari samples the right color
  if (document.documentElement) {
    document.documentElement.style.backgroundColor = color;
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }
  if (document.body) {
    document.body.style.backgroundColor = color;
    document.body.style.colorScheme = isDark ? 'dark' : 'light';
  }

  // 2. Update existing theme-color meta tags in place without calling .remove(),
  // because React 19 / Next.js 16 owns those <head> HostHoistable nodes and calling
  // .remove() causes removeChild(null) crashes on client-side navigation.
  const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
  if (themeMetas.length > 0) {
    themeMetas.forEach((el) => {
      if (el.getAttribute('content') !== color) {
        el.setAttribute('content', color);
      }
    });
  } else {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', color);
    document.head.appendChild(meta);
  }

  // 3. Update iOS apple-mobile-web-app-status-bar-style in place (no .remove())
  const statusBarStyle = isDark ? 'black-translucent' : 'default';
  const appleMetas = document.querySelectorAll(
    'meta[name="apple-mobile-web-app-status-bar-style"]',
  );
  if (appleMetas.length > 0) {
    appleMetas.forEach((el) => {
      if (el.getAttribute('content') !== statusBarStyle) {
        el.setAttribute('content', statusBarStyle);
      }
    });
  } else {
    const appleMeta = document.createElement('meta');
    appleMeta.setAttribute('name', 'apple-mobile-web-app-status-bar-style');
    appleMeta.setAttribute('content', statusBarStyle);
    document.head.appendChild(appleMeta);
  }
}

function ThemeColorWatcher() {
  const { resolvedTheme } = useTheme();

  React.useEffect(() => {
    if (!resolvedTheme) {
      return;
    }
    updateStatusThemeColor(resolvedTheme === 'dark');
  }, [resolvedTheme]);

  React.useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }

    // MutationObserver catches theme class additions/removals synchronously
    const observer = new MutationObserver(() => {
      const isDark = document.documentElement.classList.contains('dark');
      updateStatusThemeColor(isDark);
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  return null;
}

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider {...props}>
      <ThemeColorWatcher />
      {children}
    </NextThemesProvider>
  );
}
