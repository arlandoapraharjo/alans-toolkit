import { useEffect, useMemo, useState } from 'react';
import { Check, House, MoonStar, ShieldCheck, SunMedium } from 'lucide-react';
import { Link, Outlet, ScrollRestoration } from 'react-router';
import { THEMES, getTheme, readThemePreset, saveThemePreset, type ThemeId } from '../../lib/themes';
import { runThemeTransition } from '../../lib/themeTransition';
import { DropdownNavigation, type DropdownNavItem } from '../ui/dorpdown-navigation';

function isDarkRoot(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
}

export default function SiteLayout() {
  const [dark, setDark] = useState(isDarkRoot);
  const [themePreset, setThemePreset] = useState<ThemeId>(readThemePreset);

  // Keep header state in sync with both `dark` class and `data-theme` changes (e.g. from /tasks).
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      setDark(root.classList.contains('dark'));
      const attr = root.dataset.theme;
      if (attr === 'blueprint' || attr === 'dune' || attr === 'graphite') {
        setThemePreset(attr);
      }
    };
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    return () => observer.disconnect();
  }, []);

  const navItems = useMemo<DropdownNavItem[]>(() => {
    const applyMode = (next: 'light' | 'dark') => {
      runThemeTransition(undefined, () => {
        document.documentElement.classList.toggle('dark', next === 'dark');
        setDark(next === 'dark');
        try {
          localStorage.setItem('oc.theme', next);
        } catch {
          /* storage may be unavailable in private mode */
        }
        document
          .querySelector('meta[name="theme-color"]')
          ?.setAttribute('content', getTheme(themePreset).tokens[next].bg);
      });
    };

    const applyPreset = (next: ThemeId) => {
      if (next === themePreset) return;
      runThemeTransition(undefined, () => {
        setThemePreset(next);
        saveThemePreset(next);
        document.documentElement.dataset.theme = next;
        const mode: 'light' | 'dark' = isDarkRoot() ? 'dark' : 'light';
        document
          .querySelector('meta[name="theme-color"]')
          ?.setAttribute('content', getTheme(next).tokens[mode].bg);
      });
    };

    return [
      {
        id: 'explore',
        label: 'Explore',
        subMenus: [
          {
            title: 'Site',
            items: [
              {
                label: 'Home',
                description: 'Feature folders & overview',
                icon: House,
                to: '/',
              },
              {
                label: 'Privacy',
                description: 'Local-only guarantee',
                icon: ShieldCheck,
                to: '/privacy',
              },
            ],
          },
        ],
      },
      {
        id: 'theme',
        label: 'Theme',
        subMenus: [
          {
            title: 'Palette',
            items: THEMES.map(theme => ({
              label: theme.name,
              description: theme.tagline,
              icon: Check,
              active: theme.id === themePreset,
              swatch: {
                light: theme.tokens.light.bg,
                dark: theme.tokens.dark.bg,
                accent: theme.tokens.dark.accent,
              },
              onSelect: () => applyPreset(theme.id),
            })),
          },
          {
            title: 'Appearance',
            items: [
              {
                label: 'Light',
                description: 'Bright surface tokens',
                icon: SunMedium,
                active: !dark,
                onSelect: () => applyMode('light'),
              },
              {
                label: 'Dark',
                description: 'Low-glare dark tokens',
                icon: MoonStar,
                active: dark,
                onSelect: () => applyMode('dark'),
              },
            ],
          },
        ],
      },
    ];
  }, [dark, themePreset]);

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-fg">
      <ScrollRestoration />
      <header className="border-b border-border bg-panel">
        <div className="mx-auto flex h-12 w-full max-w-[960px] items-center justify-between gap-3 px-5 sm:px-8">
          <Link
            to="/"
            className="flex shrink-0 items-center gap-2 rounded-full text-[13px] font-semibold tracking-tight text-fg"
          >
            <span
              aria-hidden
              className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-fg"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
            Overclocked
          </Link>

          <nav aria-label="Primary">
            <DropdownNavigation items={navItems} />
          </nav>
        </div>
      </header>
      <div className="flex-1">
        <Outlet />
      </div>
      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2 px-5 py-4 text-[11px] text-muted sm:px-8">
          <p>Files stay on this device. No accounts, no uploads, no tracking.</p>
          <Link
            to="/privacy"
            className="rounded-full px-1 underline-offset-2 hover:text-fg hover:underline"
          >
            Privacy
          </Link>
        </div>
      </footer>
    </div>
  );
}
