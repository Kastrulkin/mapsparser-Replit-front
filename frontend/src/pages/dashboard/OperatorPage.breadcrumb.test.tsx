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

it.each([
  'Запусти первичную настройку',
  'Запусти апервичную настройку',
  'Проведи первчиную настройку',
  'Начать первичную настройку',
])('opens the setup instead of asking for clarification for “%s”', async (request) => {
  window.localStorage.setItem('language', 'ru');
  vi.mocked(api.post).mockClear();
  vi.mocked(api.get).mockResolvedValue({ data: { messages: [], available: true, can_edit: true, setup: null } });
  render(<MemoryRouter initialEntries={['/dashboard/operator?business_id=company']}>
    <LanguageProvider>
      <OperatorWorkspace context={{ currentBusinessId: 'company', currentBusiness: { id: 'company', name: 'Компания' } }} />
    </LanguageProvider>
  </MemoryRouter>);
  const input = await screen.findByRole('textbox', { name: 'Вопрос или поручение для LocalOS' });
  fireEvent.change(input, { target: { value: request } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(await screen.findByText('Пришлите ссылку на карты, сайт или соцсеть.')).toBeVisible();
  expect(api.post).not.toHaveBeenCalled();
});

it('asks before repeating a saved setup and cancels without starting a job', async () => {
  window.localStorage.setItem('language', 'ru');
  vi.mocked(api.post).mockClear();
  vi.mocked(api.get).mockResolvedValue({ data: { messages: [], available: true, setup: {
    business_id: 'company', revision: 7, can_edit: true, saved: true, started: false,
    profile: { name: 'Компания' }, sources: [], services: [], facts: [], activity: [],
    category_keywords: [], profile_choices: [], comparisons: [], seo_prepared: true, seo_dirty: false,
  } } });
  vi.mocked(api.post).mockResolvedValue({ data: { available: true, setup: null } });
  render(<MemoryRouter initialEntries={['/dashboard/operator?business_id=company']}>
    <LanguageProvider>
      <OperatorWorkspace context={{ currentBusinessId: 'company', currentBusiness: { id: 'company', name: 'Компания' } }} />
    </LanguageProvider>
  </MemoryRouter>);
  const input = await screen.findByRole('textbox', { name: 'Вопрос или поручение для LocalOS' });
  fireEvent.change(input, { target: { value: 'Запусти первичную настройку ещё раз' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  const confirmation = await screen.findByRole('alertdialog', { name: 'Повторить первичную настройку?' });
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.click(within(confirmation).getByRole('button', { name: 'Отмена' }));
  expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Повторить настройку' }));
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Запустить заново' }));
  expect(api.post).toHaveBeenCalledExactlyOnceWith('/operator/initial-setup/company', {
    action: 'restart', confirmed: true, revision: 7,
  });
});

it('opens the network setup for the chat command without calling the paid chat', async () => {
  window.localStorage.setItem('language', 'ru');
  vi.mocked(api.post).mockClear();
  vi.mocked(api.get).mockImplementation(async path => ({ data: path.endsWith('/network-points')
    ? { network: { id: 'network', name: 'Бисквит', points: [], partners: [], can_manage: true, working: false } }
    : { messages: [], available: true, can_edit: true, setup: null, network_business_id: 'network' } }));
  render(<MemoryRouter initialEntries={['/dashboard/operator?business_id=network']}>
    <LanguageProvider>
      <OperatorWorkspace context={{ currentBusinessId: 'network', currentBusiness: { id: 'network', name: 'Бисквит' } }} />
    </LanguageProvider>
  </MemoryRouter>);
  const input = await screen.findByRole('textbox', { name: 'Вопрос или поручение для LocalOS' });
  fireEvent.change(input, { target: { value: 'Проведи первичную настройку сети' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(await screen.findByRole('heading', { name: 'Точки сети' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Найти остальные точки' })).toBeVisible();
  expect(api.post).not.toHaveBeenCalled();
});

it('asks for confirmation before making a new standalone cabinet the parent of a network', async () => {
  window.localStorage.setItem('language', 'ru');
  vi.mocked(api.post).mockClear();
  vi.mocked(api.get).mockImplementation(async path => ({ data: path.endsWith('/network-points')
    ? { network: { id: 'company', name: 'Бисквит', points: [], partners: [], can_manage: true, working: false } }
    : { messages: [], available: true, can_edit: true, can_enable_network: true, setup: null } }));
  vi.mocked(api.post).mockResolvedValue({ data: { available: true, can_edit: true, setup: null, network_business_id: 'company' } });
  render(<MemoryRouter initialEntries={['/dashboard/operator?business_id=company']}>
    <LanguageProvider>
      <OperatorWorkspace context={{ currentBusinessId: 'company', currentBusiness: { id: 'company', name: 'Бисквит' } }} />
    </LanguageProvider>
  </MemoryRouter>);
  const input = await screen.findByRole('textbox', { name: 'Вопрос или поручение для LocalOS' });
  fireEvent.change(input, { target: { value: 'Проведи первичную настройку сети' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  const button = await screen.findByRole('button', { name: 'Сделать кабинет головным' });
  fireEvent.click(button);
  const confirm = await screen.findByRole('alertdialog');
  expect(api.post).not.toHaveBeenCalled();
  fireEvent.click(within(confirm).getByRole('button', { name: 'Отмена' }));
  expect(api.post).not.toHaveBeenCalled();

  fireEvent.click(button);
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Подтвердить' }));
  expect(await screen.findByRole('heading', { name: 'Точки сети' })).toBeVisible();
  expect(api.post).toHaveBeenCalledExactlyOnceWith('/operator/initial-setup/company', {
    action: 'enable_network', confirmed: true, revision: undefined,
  });
});
