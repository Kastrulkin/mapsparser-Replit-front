import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ThemeProvider, DASHBOARD_THEME_KEY } from './theme-provider';
import { useTheme } from './theme-provider.logic';

function Choice() {
    const { theme, setTheme } = useTheme();
    return <><output>{theme}</output><button onClick={() => setTheme('dark')}>Dark</button><button onClick={() => setTheme('light')}>Light</button></>;
}
beforeEach(() => { localStorage.clear(); document.documentElement.className = ''; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('starts light even when the operating system prefers dark and legacy settings exist', () => {
    localStorage.setItem('vite-ui-theme', 'dark');
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true, media: '(prefers-color-scheme: dark)', onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; } });
    render(<ThemeProvider><Choice /></ThemeProvider>);
    expect(document.documentElement).toHaveClass('light');
    expect(document.documentElement).not.toHaveClass('dark');
});
it('remembers explicit choices after remount and restores public pages to light', () => {
    const view = render(<ThemeProvider><Choice /></ThemeProvider>);
    fireEvent.click(screen.getByText('Dark'));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem(DASHBOARD_THEME_KEY)).toBe('dark');
    view.unmount();
    expect(document.documentElement).not.toHaveClass('dark');
    render(<ThemeProvider><Choice /></ThemeProvider>);
    expect(document.documentElement).toHaveClass('dark');
    fireEvent.click(screen.getByText('Light'));
    expect(localStorage.getItem(DASHBOARD_THEME_KEY)).toBe('light');
    expect(document.documentElement.style.colorScheme).toBe('light');
});
it('uses light for an unsupported saved value', () => {
    localStorage.setItem(DASHBOARD_THEME_KEY, 'system');
    render(<ThemeProvider><Choice /></ThemeProvider>);
    expect(document.documentElement).toHaveClass('light');
});
it('keeps switching usable when browser storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('Blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Blocked'); });
    render(<ThemeProvider><Choice /></ThemeProvider>);
    fireEvent.click(screen.getByText('Dark'));
    expect(document.documentElement).toHaveClass('dark');
});
