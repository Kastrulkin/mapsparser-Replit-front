import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ru } from '@/i18n/locales/ru';
import { newAuth } from '@/lib/auth_new';
import type { BusinessRecord } from '@/types/business';
import { ProfilePage } from './ProfilePage';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn(), getCurrentUserSync: vi.fn(), updateProfile: vi.fn() } }));
vi.mock('@/i18n/LanguageContext.logic', async () => { const { ru } = await import('@/i18n/locales/ru'); return { useLanguage: () => ({ language: 'ru', t: ru }) }; });
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock('@/components/NetworkManagement', () => ({ NetworkManagement: () => null }));
vi.mock('@/components/business-knowledge/BusinessKnowledge', () => ({ BusinessKnowledge: () => null }));
vi.mock('@/components/SubscriptionManagement', () => ({ SubscriptionManagement: () => <div data-testid="subscription-management" /> }));
vi.mock('@/components/dashboard/BusinessMembers', () => ({ BusinessMembers: () => <div data-testid="business-members" /> }));
vi.mock('@/components/dashboard/BusinessAdditionalSettings', () => ({ BusinessAdditionalSettings: () => null }));
vi.mock('@/components/UserTokenUsageSummary', () => ({ UserTokenUsageSummary: () => null }));
vi.mock('@/components/operator/ContentRules', () => ({ ContentRules: () => null }));

const business: BusinessRecord = { id: 'new-business', name: 'Рога и копыта', owner_id: 'new-user' };
const account = { id: 'new-user', email: 'onboarding@example.test', name: 'Тестовый пользователь' };
let savedMapLinks: { url: string }[] = [];
const Context = () => <Outlet context={{ user: account, currentBusinessId: business.id, currentBusiness: business, businesses: [business], setBusinesses: vi.fn(), updateBusiness: vi.fn(), reloadBusinesses: vi.fn() }} />;
function renderProfile(path = '/dashboard/profile') {
  render(<TooltipProvider><MemoryRouter initialEntries={[path]}><Routes><Route element={<Context />}><Route path="/dashboard/profile" element={<ProfilePage />} /></Route></Routes></MemoryRouter></TooltipProvider>);
}
const businessEditButton = () => screen.getByRole('button', { name: 'Редактировать данные' });
const waitForBusiness = () => waitFor(() => expect(businessEditButton()).toBeEnabled());
beforeEach(() => {
  savedMapLinks = [];
  business.owner_id = account.id;
  delete business.owner_name;
  business.subscription_tier = 'trial';
  business.subscription_status = 'active';
  Element.prototype.scrollIntoView = vi.fn();
  vi.mocked(newAuth.makeRequest).mockReset();
  window.localStorage.clear();
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, status: 'idle' }) }));
  vi.mocked(newAuth.makeRequest).mockImplementation(async (path) => {
    if (path.startsWith('/client-info')) return { businessName: business.name, address: 'Тестовая улица, 1', city: 'Санкт-Петербург', workingHours: '', mapLinks: savedMapLinks };
    if (path === '/business-types') return { types: [{ type_key: 'other', label: 'Другое' }] };
    return { success: true, is_network: false, locations: [] };
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('new business profile setup', () => {
  it('waits for the saved business data before allowing editing', async () => {
    const defaultRequest = vi.mocked(newAuth.makeRequest).getMockImplementation();
    let finishLoad: (data: { businessName: string; mapLinks: [] }) => void = () => undefined;
    const pending = new Promise<{ businessName: string; mapLinks: [] }>(resolve => { finishLoad = resolve; });
    vi.mocked(newAuth.makeRequest).mockImplementation(async (path, options) => {
      if (path.startsWith('/client-info')) return pending;
      return defaultRequest?.(path, options);
    });
    renderProfile();
    const edit = businessEditButton();
    expect(edit).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Добавить ссылку на карту' })).toBeDisabled();
    finishLoad({ businessName: business.name, mapLinks: [] });
    await waitForBusiness();
    expect(edit).toBeEnabled();
    fireEvent.click(edit);
    expect(screen.getByDisplayValue(business.name)).toBeEnabled();
  });

  it('opens and focuses the time-zone field when saving a new city requires it', async () => {
    const defaultRequest = vi.mocked(newAuth.makeRequest).getMockImplementation();
    vi.mocked(newAuth.makeRequest).mockImplementation(async (path, options) => {
      if (path === '/client-info' && options?.method === 'POST') {
        throw new Error('Укажите часовой пояс для нового города.');
      }
      return defaultRequest?.(path, options);
    });
    renderProfile();
    await waitForBusiness();
    fireEvent.click(businessEditButton());
    fireEvent.change(screen.getByDisplayValue('Санкт-Петербург'), { target: { value: 'Новый учебный город' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }));
    await screen.findByText('Укажите часовой пояс для нового города.');
    const timezone = screen.getByLabelText('Часовой пояс бизнеса');
    expect(timezone.closest('details')).toHaveAttribute('open');
    expect(timezone).toHaveFocus();
    expect(screen.getByDisplayValue('Новый учебный город')).toBeEnabled();
  });


  it('discards business edits and an added map row on cancel without saving', async () => {
    savedMapLinks = [{ url: 'https://yandex.ru/maps/org/123/' }];
    renderProfile();
    await waitForBusiness();
    const edit = businessEditButton();
    fireEvent.click(edit);
    const name = screen.getByDisplayValue(business.name);
    fireEvent.change(name, { target: { value: 'Отменённое название' } });
    fireEvent.click(screen.getByRole('button', { name: 'Добавить ссылку' }));
    fireEvent.change(screen.getByRole('textbox', { name: `${ru.dashboard.profile.mapLinks} 2` }), { target: { value: 'https://2gis.ru/spb/firm/123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(screen.queryByDisplayValue('Отменённое название')).not.toBeInTheDocument();
    expect(screen.getAllByText(business.name, { exact: true })).toHaveLength(2);
    expect(screen.queryByRole('textbox', { name: `${ru.dashboard.profile.mapLinks} 2` })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Сохранить изменения' })).not.toBeInTheDocument();
    expect(newAuth.makeRequest).not.toHaveBeenCalledWith('/client-info', expect.objectContaining({ method: 'POST' }));
    await waitFor(() => expect(businessEditButton()).toHaveFocus());
  });

  it('restores the personal profile draft on cancel and starts the next edit with saved values', async () => {
    renderProfile('/dashboard/profile?section=account');
    fireEvent.click(screen.getAllByRole('button', { name: 'Редактировать' })[0]);
    fireEvent.change(screen.getByDisplayValue('Тестовый пользователь'), { target: { value: 'Отменённое имя' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(screen.queryByDisplayValue('Отменённое имя')).not.toBeInTheDocument();
    expect(screen.getByDisplayValue('Тестовый пользователь')).toBeDisabled();
    const edit = screen.getAllByRole('button', { name: 'Редактировать' })[0];
    await waitFor(() => expect(edit).toHaveFocus());
    fireEvent.click(edit);
    expect(screen.getByDisplayValue('Тестовый пользователь')).toBeEnabled();
    expect(newAuth.makeRequest).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ method: 'POST' }));
  });

  it('places both messenger choices inside the profile after the main page heading', async () => {
    renderProfile('/dashboard/profile?section=account');
    const heading = screen.getByRole('heading', { level: 1, name: 'Мой профиль' });
    const group = screen.getByRole('group', { name: 'Уведомления и управление' });
    const telegram = within(group).getByRole('link', { name: 'Telegram' });
    const max = within(group).getByRole('link', { name: 'MAX · бета' });
    expect(heading.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(telegram).toHaveAttribute('href', '/dashboard/settings?focus=telegram');
    expect(max).toHaveAttribute('href', '/dashboard/max');
    expect(screen.queryByRole('link', { name: 'Подключить LocalOS к MAX' })).not.toBeInTheDocument();
    expect(newAuth.makeRequest).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ method: 'POST' }));
  });

  it('explains the required plan before promising an audit to an unpaid account', async () => {
    savedMapLinks = [{ url: 'https://yandex.ru/maps/org/123/' }];
    renderProfile();
    await waitForBusiness();
    expect(screen.getByRole('button', { name: 'Открыть доступ к аудиту' })).toBeVisible();
    expect(screen.queryByText(/Сохраните изменения и перейдите/)).not.toBeInTheDocument();
    expect(screen.queryByText('Можно запускать первый аудит')).not.toBeInTheDocument();
    expect(screen.getByText('Нужен тариф «Карты»')).toBeVisible();
  });

  it('keeps the direct maps action for an account with an active maps plan', async () => {
    savedMapLinks = [{ url: 'https://yandex.ru/maps/org/123/' }];
    business.subscription_tier = 'starter';
    renderProfile();
    await waitForBusiness();
    expect(await screen.findByText('Можно запускать первый аудит')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Открыть доступ к аудиту' })).not.toBeInTheDocument();
  });

  it('keeps unknown hours empty instead of treating an example as saved data', async () => {
    renderProfile();
    await waitForBusiness();
    fireEvent.click(businessEditButton());
    expect(screen.getByPlaceholderText(ru.dashboard.profile.workingHoursPlaceholder)).toHaveValue('');
  });

  it('opens and focuses the map field directly from the first-step action', async () => {
    renderProfile();
    await waitForBusiness();
    fireEvent.click(screen.getByRole('button', { name: 'Добавить ссылку на карту' }));
    const link = await screen.findByRole('textbox', { name: `${ru.dashboard.profile.mapLinks} 1` });
    await waitFor(() => expect(link).toHaveFocus());
    expect(link).toHaveValue('');
    expect(newAuth.makeRequest).not.toHaveBeenCalledWith('/client-info', expect.objectContaining({ method: 'POST' }));
  });

  it('keeps the map action on saving while the entered URL is unsaved', async () => {
    renderProfile();
    await waitForBusiness();
    fireEvent.click(screen.getByRole('button', { name: 'Добавить ссылку на карту' }));
    fireEvent.change(await screen.findByRole('textbox', { name: `${ru.dashboard.profile.mapLinks} 1` }), { target: { value: 'https://yandex.ru/maps/org/123/' } });
    expect(screen.queryByRole('button', { name: 'К картам' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Сохранить изменения' })).toBeVisible();
  });

  it('does not invent hours when saving an unrelated map link', async () => {
    renderProfile();
    await waitForBusiness();
    fireEvent.click(screen.getByRole('button', { name: 'Добавить ссылку на карту' }));
    const link = await screen.findByRole('textbox', { name: `${ru.dashboard.profile.mapLinks} 1` });
    fireEvent.change(link, { target: { value: 'https://yandex.ru/maps/org/123/' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить изменения' }));
    await waitFor(() => expect(newAuth.makeRequest).toHaveBeenCalledWith('/client-info', expect.objectContaining({ method: 'POST' })));
    const call = vi.mocked(newAuth.makeRequest).mock.calls.find(([path, options]) => path === '/client-info' && options?.method === 'POST');
    expect(call?.[1]?.body).toBeTruthy();
    expect(JSON.parse(String(call?.[1]?.body)).workingHours).toBe('');
  });

  it('keeps the business, team and billing screens separate', async () => {
    renderProfile('/dashboard/profile?business_id=new-business&scope_type=business');
    await waitForBusiness();
    expect(screen.getByRole('link', {name:'Бизнес'})).toHaveAttribute('aria-current', 'page');
    expect(screen.queryByTestId('business-members')).not.toBeInTheDocument();
    expect(screen.queryByTestId('subscription-management')).not.toBeInTheDocument();
    const team = screen.getByRole('link', {name:'Команда'});
    expect(team).toHaveAttribute('href', '/dashboard/profile?business_id=new-business&scope_type=business&section=team');
    fireEvent.click(team);
    expect(screen.getByTestId('business-members')).toBeInTheDocument();
    expect(screen.queryByRole('heading', {name:'Данные бизнеса'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', {name:'Подписка'}));
    expect(screen.getByTestId('subscription-management')).toBeInTheDocument();
    expect(screen.queryByTestId('business-members')).not.toBeInTheDocument();
    const mountedBilling = screen.getByTestId('subscription-management');
    fireEvent.click(screen.getByRole('link', {name:'Команда'}));
    expect(mountedBilling).not.toBeVisible();
    fireEvent.click(screen.getByRole('link', {name:'Подписка'}));
    expect(screen.getByTestId('subscription-management')).toBe(mountedBilling);
    expect(mountedBilling).toBeVisible();
  });

  it('opens billing from the existing checkout URL', () => {
    renderProfile('/dashboard/profile?payment=required&source=pricing&autostart=1&tier=starter#subscription');
    expect(screen.getByRole('link', {name:'Подписка'})).toHaveAttribute('aria-current', 'page');
    expect(screen.getByTestId('subscription-management')).toBeInTheDocument();
    expect(screen.queryByRole('heading', {name:'Данные бизнеса'})).not.toBeInTheDocument();
  });

  it('uses the signed-in account on My profile even in a business owned by someone else', async () => {
    business.owner_id = 'other-owner';
    business.owner_name = 'Владелец компании';
    vi.mocked(newAuth.updateProfile).mockResolvedValueOnce({user:null,error:null});
    renderProfile('/dashboard/profile?section=account');
    expect(screen.queryByDisplayValue('Владелец компании')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', {name:'Редактировать'}));
    fireEvent.change(screen.getByDisplayValue(account.name), { target: { value: 'Новое имя' } });
    fireEvent.click(screen.getByRole('button', {name:'Сохранить'}));
    await waitFor(() => expect(newAuth.updateProfile).toHaveBeenCalledWith({name:'Новое имя',phone:''}));
    expect(newAuth.makeRequest).not.toHaveBeenCalledWith(expect.stringMatching(/\/business\/.*\/profile/), expect.anything());
  });
});
