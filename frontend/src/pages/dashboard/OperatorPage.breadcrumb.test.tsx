import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { api } from '@/services/api';
import { OperatorWorkspace } from './OperatorPage';

vi.mock('@/services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));

it('renders breadcrumbs above the setup chat and returns to the selected workspace', async () => {
  window.localStorage.setItem('language', 'ru');
  vi.mocked(api.get).mockResolvedValue({ data: { messages: [], available: true, setup: null } });
  render(<MemoryRouter initialEntries={['/dashboard/operator?setup=1&business_id=company']}>
    <LanguageProvider>
      <OperatorWorkspace context={{ currentBusinessId: 'company', currentBusiness: { id: 'company', name: 'Компания' } }} />
    </LanguageProvider>
  </MemoryRouter>);
  const breadcrumb = within(await screen.findByRole('navigation', { name: 'Расположение в кабинете' }));
  expect(breadcrumb.getByRole('link', { name: 'Сегодня' })).toHaveAttribute('href', '/dashboard/today?business_id=company');
  expect(breadcrumb.getByRole('link', { name: 'Первичная настройка' })).toHaveAttribute('aria-current', 'page');
  const chat = breadcrumb.getByRole('link', { name: 'Чат с LocalOS' });
  expect(chat).toHaveAttribute('href', '/dashboard/operator?business_id=company');
  fireEvent.click(chat);
  expect(await breadcrumb.findByRole('link', { name: 'Чат с LocalOS' })).toHaveAttribute('aria-current', 'page');
});
