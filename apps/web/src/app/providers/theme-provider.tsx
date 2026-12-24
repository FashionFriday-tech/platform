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
  const statusBarStyle = isDark ? 'black-translucent' : 'default';

  // 1. Force root elements' inline background & colorScheme so iOS Safari samples the right color
  if (document.documentElement) {
    document.documentElement.style.backgroundColor = color;
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }
  if (document.body) {
    document.body.style.backgroundColor = color;
    document.body.style.colorScheme = isDark ? 'dark' : 'light';
  }

  // 2. Update any React/Next-managed theme-color meta tags IN PLACE (never call .remove() on them).
  const existingMetas = document.querySelectorAll(
    'meta[name="theme-color"]:not([data-ff-dynamic-theme-color])',
  );
  existingMetas.forEach((el) => {
    if (el.getAttribute('content') !== color) {
      el.setAttribute('content', color);
    }
    if (el.hasAttribute('media')) {
      el.removeAttribute('media');
    }
  });

  // 3. Replace ONLY our own dedicated trailing <meta name="theme-color"> node.
  //    Creating a fresh node at the end of <head> forces iOS Safari & Android Chrome
  //    to repaint the mobile status bar INSTANTLY without touching React-owned nodes.
  const prevDynamic = document.querySelector('meta[data-ff-dynamic-theme-color="true"]');
  if (prevDynamic && prevDynamic.parentNode === document.head) {
    prevDynamic.parentNode.removeChild(prevDynamic);
  }
  const dynamicMeta = document.createElement('meta');
  dynamicMeta.setAttribute('name', 'theme-color');
  dynamicMeta.setAttribute('content', color);
  dynamicMeta.setAttribute('data-ff-dynamic-theme-color', 'true');
  document.head.appendChild(dynamicMeta);

  // 4. Update iOS apple-mobile-web-app-status-bar-style in place (no .remove() on React-owned tags)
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

  // 5. Force WebKit/Safari to re-sample the top bar background immediately
  void document.documentElement.offsetHeight;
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
