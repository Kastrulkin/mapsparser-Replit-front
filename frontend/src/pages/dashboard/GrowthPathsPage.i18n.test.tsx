import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { newAuth } from '@/lib/auth_new';
import { GrowthPathsPage } from './GrowthPathsPage';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));

afterEach(() => {
  cleanup();
  localStorage.removeItem('language');
  vi.resetAllMocks();
});

function renderPaths() {
  render(
    <LanguageProvider>
      <MemoryRouter initialEntries={["/dashboard/growth-paths"]}>
        <Routes>
          <Route element={<Outlet context={{ currentBusinessId: 'salon' }} />}>
            <Route path="/dashboard/growth-paths" element={<GrowthPathsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  );
}

it('renders French cards and keeps action links localized with a Russian API label', async () => {
  localStorage.setItem('language', 'fr');
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (!path.startsWith('/growth-paths?')) return {};
    return { paths: [
      { flow_type: 'maps', status: 'available', access: { status: 'available' } },
      { flow_type: 'content', status: 'available', access: { status: 'available' },
        action: { id: 'draft', cta_label: 'Открыть черновик', cta_target: { screen: 'content' } } },
    ] };
  });
  renderPaths();
  expect(await screen.findByRole('heading', { name: 'Mettre vos fiches à jour' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Vérifier une fiche' })).toHaveAttribute('href', '/dashboard/card?business_id=salon');
  expect(screen.getByRole('link', { name: /ouvrir/i }).getAttribute('href')).toBe('/dashboard/content?journey_action=draft&business_id=salon');
  expect(screen.queryByText('Открыть черновик')).not.toBeInTheDocument();
});

it('shows a Thai failure message and recovers on retry', async () => {
  localStorage.setItem('language', 'th');
  let loadCount = 0;
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (!path.startsWith('/growth-paths?')) return {};
    if (++loadCount === 1) throw new Error('Ошибка сервера');
    return { paths: [] };
  });
  renderPaths();
  expect(await screen.findByRole('alert')).toHaveTextContent('โหลดทางเลือกไม่สำเร็จ');
  fireEvent.click(screen.getByRole('button', { name: 'ลองอีกครั้ง' }));
  expect(await screen.findByRole('heading', { name: 'ยังไม่มีทางเลือก' })).toBeVisible();
});

it('renders six human-language directions in Spanish without a separate map-content direction', async () => {
    localStorage.setItem('language', 'es');
    vi.mocked(newAuth.makeRequest).mockResolvedValue({
      paths: [
        { flow_type: 'maps', title: 'Карты', status: 'not_started', opportunity: 'Исправить карточку', access: { status: 'available', reason: 'Доступно', cta_label: 'Открыть карты', cta_target: { screen: 'progress' } } },
        { flow_type: 'maps_content', title: 'Контент для карточек', status: 'not_started', opportunity: 'Готовить новости', access: { status: 'available', reason: 'Доступно', cta_label: 'Открыть новости для карт', cta_target: { screen: 'card_news' } } },
        { flow_type: 'content', title: 'Контент', status: 'not_started', opportunity: 'Подготовить публикацию', access: { status: 'available', reason: 'Доступно', cta_label: 'Открыть контент', cta_target: { screen: 'content' } } },
        { flow_type: 'influencer', title: 'Инфлюенсеры', status: 'not_started', opportunity: 'Найти авторов', access: { status: 'available', reason: 'Доступно', cta_label: 'Открыть авторов', cta_target: { screen: 'influencers' } } },
        { flow_type: 'partnership', title: 'Партнёрства', status: 'not_started', opportunity: 'Найти партнёра', access: { status: 'available', reason: 'Доступно', cta_label: 'Открыть партнёров', cta_target: { screen: 'partnerships' } } },
        { flow_type: 'automation', title: 'Автоматизация', status: 'not_started', opportunity: 'Поручить задачи', access: { status: 'available', reason: 'Доступно', cta_label: 'Открыть автоматизацию', cta_target: { screen: 'agents' } } },
        { flow_type: 'average_ticket', title: 'Средний чек', status: 'not_started', opportunity: 'Собрать пакеты услуг', access: { status: 'available', reason: 'Доступно', cta_label: 'Открыть средний чек', cta_target: { screen: 'average_ticket' } } },
      ],
    });

    renderPaths();

    expect(await screen.findByRole('heading', { level: 1, name: 'Elige una dirección' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Pon tus fichas al día' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Encuentra creadores locales' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Encuentra negocios para recomendaros' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Deja de pensar cada vez qué publicar' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Descubre qué más ofrecer a cada cliente' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Quita de encima las tareas repetitivas' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Контент для карточек' })).not.toBeInTheDocument();
    expect(screen.getAllByText('Sin iniciar')).toHaveLength(6);
  });

it('shows a German tariff restriction and keeps the return link', async () => {
  localStorage.setItem('language', 'de');
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (!path.startsWith('/growth-paths?')) return {};
    return { paths: [{
      flow_type: 'automation',
      status: 'payment_required',
      access: {
        status: 'payment_required',
        reason: 'Нужен другой тариф',
        cta_label: 'Посмотреть тарифы',
        cta_target: {},
      },
    }] };
  });

  renderPaths();
  const note = await screen.findByRole('note');
  expect(note).toHaveTextContent('Diese Funktion ist in einem anderen Tarif enthalten.');
  const link = screen.getByRole('link', { name: 'Tarife ansehen' });
  const target = new URL(link.getAttribute('href') ?? '', 'https://localos.pro');
  expect(target.pathname).toBe('/dashboard/profile');
  expect(target.searchParams.get('focus')).toBe('subscription');
  expect(target.hash).toBe('#subscription');
  expect(target.searchParams.get('return_to')).toBe('/dashboard/growth-paths');
});
