import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { newAuth } from '@/lib/auth_new';
import { TooltipProvider } from './ui/tooltip';
import { DashboardSidebar } from './DashboardSidebar';
import { DashboardLogoutButton } from './DashboardLogoutButton';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

it('shows logout in the mobile sheet only and blocks double submission', async () => {
  localStorage.setItem('language', 'ru');
  const signOut = vi.spyOn(newAuth, 'signOut').mockImplementation(() => new Promise(() => {}));
  render(<MemoryRouter><LanguageProvider><TooltipProvider>
    <DashboardSidebar />
    <DashboardSidebar isMobile />
  </TooltipProvider></LanguageProvider></MemoryRouter>);
  expect(screen.queryByRole('button', { name: 'Выйти' })).toBeNull();
  fireEvent.click(await screen.findByRole('button', { name: 'Меню' }));
  const button = await screen.findByRole('button', { name: 'Выйти' });
  expect(button).toHaveTextContent('Выйти');
  expect(screen.getByRole('link', { name: 'Сегодня' })).toHaveFocus();
  fireEvent.click(button);
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(signOut).toHaveBeenCalledTimes(1);
});

it.each([[false, '/login'], [true, '/']])('uses the existing session exit for demo=%s', async (demo, path) => {
  localStorage.setItem('language', 'ru');
  const replace = vi.fn();
  vi.spyOn(newAuth, 'signOut').mockResolvedValue();
  render(<LanguageProvider><DashboardLogoutButton demoMode={demo} /></LanguageProvider>);
  const button = await screen.findByRole('button', { name: 'Выйти' });
  vi.stubGlobal('location', { replace });
  fireEvent.click(button);
  await waitFor(() => expect(replace).toHaveBeenCalledWith(path));
});
