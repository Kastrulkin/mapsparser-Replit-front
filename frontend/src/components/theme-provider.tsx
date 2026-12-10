import { useCallback, useLayoutEffect, useState, type ReactNode } from 'react';
import { type Theme, ThemeProviderContext } from './theme-provider.logic';

export const DASHBOARD_THEME_KEY = 'localos-dashboard-theme';

function savedTheme(storageKey: string): Theme {
    try {
        return localStorage.getItem(storageKey) === 'dark' ? 'dark' : 'light';
    } catch {
        return 'light';
    }
}

export function ThemeProvider({ children, storageKey = DASHBOARD_THEME_KEY }: {
    children: ReactNode;
    storageKey?: string;
}) {
    const [theme, updateTheme] = useState<Theme>(() => savedTheme(storageKey));
    const setTheme = useCallback((next: Theme) => {
        updateTheme(next);
        try { localStorage.setItem(storageKey, next); } catch { /* Keep the choice for this session. */ }
    }, [storageKey]);

    useLayoutEffect(() => {
        const root = document.documentElement;
        root.classList.toggle('dark', theme === 'dark');
        root.classList.toggle('light', theme === 'light');
        root.style.colorScheme = theme;
        return () => {
            root.classList.remove('dark');
            root.classList.add('light');
            root.style.colorScheme = 'light';
        };
    }, [theme]);

    return <ThemeProviderContext.Provider value={{ theme, setTheme }}>{children}</ThemeProviderContext.Provider>;
}
