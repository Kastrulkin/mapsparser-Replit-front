import { contentPhotoRecommendationCopy } from '@/i18n/contentPhotoRecommendationCopy';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AudienceInsights } from '@/components/AudienceInsights';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { contentMediaActionCopy } from '@/i18n/contentMediaActionCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { contentMediaLibraryCopy } from '@/i18n/contentMediaLibraryCopy';
import { contentPhotoPickerCopy } from '@/i18n/contentPhotoPickerCopy';
import { contentPhotoCategoryLabel } from '@/i18n/contentPhotoCategoryCopy';
import { contentPlanCreateCopy } from '@/i18n/contentPlanCreateCopy';
import { getContentWorkspaceCopy } from '@/i18n/contentWorkspaceCopy';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { newAuth } from '@/lib/auth_new';
import { ContentPage } from './ContentPage';

vi.mock('@/lib/auth_new', () => ({
  newAuth: {
    makeRequest: vi.fn(),
    getToken: vi.fn(() => ''),
  },
}));

describe('Content audience workspace localization', () => {
  beforeEach(() => {
    vi.mocked(newAuth.makeRequest).mockReset();
    window.localStorage.clear();
    window.localStorage.setItem('language', 'el');
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ items: [] });
  });

  it('renders the Greek audience heading and useful empty state without Russian copy', async () => {
    const { container } = render(
      <LanguageProvider>
        <AudienceInsights businessId="demo-business" />
      </LanguageProvider>,
    );

    expect(await screen.findByRole('heading', { name: 'Τι απασχολεί το κοινό' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Δεν υπάρχουν ακόμη επαναλαμβανόμενα θέματα')).toBeInTheDocument());
    expect(container.textContent).not.toMatch(/[А-Яа-яЁё]/);
  });

  it('translates a standard recommendation and a failed decision in Spanish', async () => {
    const label = 'Horario de atención';
    vi.mocked(newAuth.makeRequest).mockImplementation(async (_path, options) => {
      if (options?.method === 'POST') throw new Error('Не удалось сохранить решение');
      return { items: [{
        id: 'insight-1', label, priority_score: 85, messages_count: 12, sources_count: 3,
        content_angle: `Раскрыть тему «${label}» на конкретном примере бизнеса.`,
      }] };
    });
    render(
      <LanguageContext.Provider value={{ language: 'es', setLanguage: vi.fn(), t: en }}>
        <AudienceInsights businessId="demo-business" />
      </LanguageContext.Provider>,
    );

    expect(await screen.findByText('Explica «Horario de atención» con un ejemplo real de tu negocio.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: getContentWorkspaceCopy('es').useInPlan }));
    expect(await screen.findByRole('alert')).toHaveTextContent(getContentWorkspaceCopy('es').saveError);
  });

  it('shows a Kazakh recommendation for a salon topic from the server', async () => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ items: [{
      id: 'salon-insight', industry: 'beauty', label: 'ручная рутина',
      display_label: 'Что упрощает запись для клиента',
      content_angle: 'Рассказать, как клиент может выбрать услугу и удобное время без лишних звонков и переписки.',
    }] });
    render(
      <LanguageContext.Provider value={{ language: 'kk', setLanguage: vi.fn(), t: en }}>
        <AudienceInsights businessId="demo-business" />
      </LanguageContext.Provider>,
    );
    expect(await screen.findByRole('heading', { name: 'Қызметке жазылуды жеңілдету' })).toBeVisible();
    expect(screen.getByText(/Қызмет пен уақытты қайта-қайта қоңырау шалмай/)).toBeVisible();
    expect(screen.queryByText('Что упрощает запись для клиента')).not.toBeInTheDocument();
  });

  it('shows a Spanish recommendation for a flight change from the server', async () => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ items: [{
      id: 'travel-insight', industry: 'transfers', label: 'Изменение рейса ломает организацию трансфера',
      content_angle: 'Разобрать по шагам, что происходит с трансфером при переносе или отмене рейса.',
    }] });
    render(
      <LanguageContext.Provider value={{ language: 'es', setLanguage: vi.fn(), t: en }}>
        <AudienceInsights businessId="demo-business" />
      </LanguageContext.Provider>,
    );
    expect(await screen.findByRole('heading', { name: 'Qué pasa con el traslado si cambia el vuelo' })).toBeVisible();
    expect(screen.getByText(/si se cambia o se cancela el vuelo/)).toBeVisible();
  });

  it('opens the safe Turkish demo content-plan flow without API mutations or Russian copy', async () => {
    window.localStorage.setItem('language', 'tr');
    vi.mocked(newAuth.makeRequest).mockImplementation(async (path) => {
      if (path.startsWith('/content-plans/context')) return { context: {} };
      if (path.startsWith('/content-plans?')) return { plans: [{ id: 'demo-plan', period_days: 14 }] };
      if (path === '/content-plans/demo-plan') {
        return {
          plan: {
            id: 'demo-plan',
            period_days: 14,
            items: [{ id: 'demo-item', theme: 'Ответить на запрос клиента', draft_text: 'Yaz bakımı için kısa bir öneri.', scheduled_for: '2026-08-08' }],
          },
        };
      }
      if (path === '/content-plans/demo-plan/social-posts') {
        return {
          posts: [{ id: 'demo-post', content_plan_item_id: 'demo-item', platform: 'telegram', status: 'needs_review' }],
          summary: { needs_review: 1 },
        };
      }
      return {};
    });

    const ContextRoute = () => (
      <Outlet context={{
        user: { id: 'demo-user', demo_mode: true },
        demoMode: true,
        currentBusinessId: 'demo-business',
        currentBusiness: { id: 'demo-business', name: 'Рога и копыта' },
      }} />
    );

    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard/content']}>
        <LanguageProvider>
          <Routes>
            <Route element={<ContextRoute />}>
              <Route path="/dashboard/content" element={<ContentPage />} />
            </Route>
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'İçerik planı' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Plan oluştur' })).toBeInTheDocument();
    expect(newAuth.makeRequest).not.toHaveBeenCalled();
    await waitFor(() => expect(container.textContent).not.toMatch(/[А-Яа-яЁё]/));
  });
});


const planLanguages: Language[] = ['ru', 'en', 'fr', 'es', 'el', 'de', 'th', 'ar', 'ha', 'tr', 'hy', 'kk'];

it.each(planLanguages)('localizes plan creation while keeping the channel and format payload in %s', async (language) => {
  const ui = contentPlanCreateCopy[language];
  vi.mocked(newAuth.makeRequest).mockReset();
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (path === '/content-plans/generate') throw new Error('Сервер недоступен');
    if (path.startsWith('/content-plans/context')) return { context: {} };
    return { plans: [], items: [] };
  });
  const ContextRoute = () => <Outlet context={{
    currentBusinessId: 'example',
    currentBusiness: { id: 'example', name: 'Salon' },
    demoMode: false,
  }} />;
  render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter initialEntries={['/dashboard/content']}>
        <Routes>
          <Route element={<ContextRoute />}>
            <Route path="/dashboard/content" element={<ContentPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LanguageContext.Provider>,
  );

  fireEvent.click(await screen.findByRole('button', { name: getContentWorkspaceCopy(language).createPlan, exact: true }));
  const dialog = within(screen.getByRole('dialog', { name: ui[0] }));
  for (const index of [2, 7, 11, 13]) expect(dialog.getByText(ui[index])).toBeVisible();
  fireEvent.click(dialog.getByRole('button', { name: ui[10] }));
  expect(dialog.getByRole('button', { name: ui[10] })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(dialog.getByRole('button', { name: ui[15] }));
  fireEvent.click(dialog.getByRole('button', { name: ui[30] }));
  expect(dialog.getByText(ui[25])).toBeVisible();
  fireEvent.click(dialog.getByRole('button', { name: /Telegram/ }));
  fireEvent.click(dialog.getByRole('button', { name: ui[31] }));
  expect(await screen.findByText(language === 'ru' ? 'Сервер недоступен' : ui[33])).toBeVisible();
  const request = vi.mocked(newAuth.makeRequest).mock.calls.find(([path]) => path === '/content-plans/generate')?.[1];
  expect(JSON.parse(String(request?.body))).toMatchObject({
    business_id: 'example',
    language,
    density: 'active',
    content_mix: { sales: false },
  });
  expect(JSON.parse(String(request?.body)).content_mix.channels).not.toContain('telegram');
});


it.each(planLanguages)('localizes photo categories, coverage and empty filters in %s', async (language) => {
  const ui = contentMediaLibraryCopy[language];
  vi.mocked(newAuth.makeRequest).mockReset();
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (path.startsWith('/media-intelligence/photos?')) return {
      photos: [{ id: 'one', category: 'interior', analysis_status: 'analyzed', quality_score: 80, suitable_platforms: ['telegram'] }],
      coverage: { coverage_percent: 67, total_assets: 1, missing: [{ key: 'team', label: 'команда' }], missing_text: 'Не хватает: команда' },
    };
    return { context: {}, plans: [], items: [] };
  });
  const ContextRoute = () => <Outlet context={{
    currentBusinessId: 'example',
    currentBusiness: { id: 'example', name: 'Salon' },
    demoMode: false,
  }} />;
  render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter initialEntries={['/dashboard/content']}>
        <Routes>
          <Route element={<ContextRoute />}>
            <Route path="/dashboard/content" element={<ContentPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LanguageContext.Provider>,
  );

  fireEvent.click(await screen.findByRole('button', { name: getContentWorkspaceCopy(language).media, exact: true }));
  expect(await screen.findByText(ui[20])).toBeVisible();
  expect(screen.getByText(contentPhotoCategoryLabel(language, 'interior'))).toBeVisible();
  expect(screen.getAllByText(ui[32].replace('{categories}', contentPhotoCategoryLabel(language, 'team')))).toHaveLength(2);
  expect(screen.getAllByText('Telegram', { exact: true })).toHaveLength(1);
  fireEvent.click(screen.getByRole('button', { name: ui[18], exact: true }));
  expect(screen.getByText(ui[34])).toBeVisible();
  expect(screen.queryByText(ui[29])).not.toBeInTheDocument();
});


afterEach(() => vi.unstubAllGlobals());

it.each(planLanguages)('localizes photo upload charges and deferred analysis in %s', async (language) => {
  const ui = contentMediaActionCopy[language];
  const number = localizedNumberFormat(language);
  let uploaded = 0;
  let analyzed = 0;
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    if (String(input).endsWith('/media-intelligence/photos/upload')) {
      uploaded += 1;
      return { ok: true, json: async () => ({ success: true, photo: { id: 'photo-' + uploaded } }) };
    }
    return { ok: true, json: async () => ({ success: true }) };
  }));
  vi.mocked(newAuth.makeRequest).mockReset();
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (path.endsWith('/analyze')) {
      analyzed += 1;
      if (analyzed === 4) throw Error('Недостаточно кредитов для анализа фото.');
      return {
        charged_credits: analyzed === 1 ? 2 : 0,
        billing_source: ['general_credits', 'network_photo_quota', 'cache'][analyzed - 1],
      };
    }
    return { context: {}, plans: [], items: [], photos: [] };
  });
  const ContextRoute = () => <Outlet context={{
    currentBusinessId: 'example',
    currentBusiness: { id: 'example', name: 'Salon' },
    demoMode: false,
  }} />;
  const {container} = render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter initialEntries={['/dashboard/content']}>
        <Routes><Route element={<ContextRoute />}><Route path="/dashboard/content" element={<ContentPage />} /></Route></Routes>
      </MemoryRouter>
    </LanguageContext.Provider>,
  );

  fireEvent.click(await screen.findByRole('button', { name: getContentWorkspaceCopy(language).media, exact: true }));
  const files = Array.from({length: 4}, (_, index) => new File(['fixture'], 'image-' + index + '.jpg', { type: 'image/jpeg' }));
  const input = container.querySelector<HTMLInputElement>('main input[type="file"]');
  expect(input).not.toBeNull();
  if (!input) throw new Error('Photo upload input not found');
  fireEvent.change(input, { target: { files } });
  const waiting = ui[9].replace('{count}', number.format(1));
  const summary = await screen.findByText(text => text.includes(waiting));
  expect(summary).toHaveTextContent(ui[4].replace('{uploaded}', number.format(4)).replace('{total}', number.format(4)));
  expect(summary).toHaveTextContent(language === 'ru' ? 'Списано: 2 кредита.' : ui[6].replace('{count}', number.format(2)));
  expect(summary).toHaveTextContent(language === 'ru' ? 'В пакет вошло: 1 анализ.' : ui[7].replace('{count}', number.format(1)));
  expect(summary).toHaveTextContent(ui[8].replace('{count}', number.format(1)));
  expect(summary).not.toHaveTextContent('image-3.jpg');
});


it.each(planLanguages)('localizes photo selection and preview in %s without requesting analysis', async (language) => {
  const ui = contentPhotoPickerCopy[language];
  const plan = { id: 'plan-1', period_days: 30, items: [{
    id: 'item-1', theme: 'Test publication', draft_text: 'Test text.',
    scheduled_for: '2026-12-03', metadata_json: { generation_source: 'manual' },
  }] };
  let fail = true;
  vi.mocked(newAuth.makeRequest).mockReset();
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (path.startsWith('/content-plans?')) return { plans: [plan] };
    if (path === '/content-plans/plan-1') return { plan };
    if (path.startsWith('/media-intelligence/posts/')) return {
      recommendation: { status: 'weak', selected_asset: { id: 'selected', category: 'interior', original_url: 'https://example.test/fixture.jpg' } },
    };
    if (path.startsWith('/media-intelligence/photos?')) return {
      photos: [{ id: 'candidate', category: 'interior', analysis_status: 'analysis_failed' }],
    };
    if (path === '/media-intelligence/photos/candidate/usage') {
      if (fail) throw Error('Ошибка сохранения');
      return { approvals_reset: 0 };
    }
    return { context: {}, posts: [] };
  });
  const ContextRoute = () => <Outlet context={{
    currentBusinessId: 'example', currentBusiness: { id: 'example', name: 'Salon' }, demoMode: false,
  }} />;
  render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter initialEntries={['/dashboard/content?plan_id=plan-1&item_id=item-1']}>
        <Routes><Route element={<ContextRoute />}><Route path="/dashboard/content" element={<ContentPage />} /></Route></Routes>
      </MemoryRouter>
    </LanguageContext.Provider>,
  );

  expect(await screen.findByText(contentPhotoRecommendationCopy[language][5])).toBeVisible();
  fireEvent.click(await screen.findByRole('button', { name: ui[10] }));
  const preview = within(screen.getByRole('dialog', { name: ui[12], exact: true }));
  fireEvent.error(preview.getByRole('img'));
  expect(await preview.findByRole('alert')).toHaveTextContent(ui[17]);
  fireEvent.click(preview.getByRole('button', { name: ui[14] }));
  expect(preview.getByRole('img')).toBeVisible();
  fireEvent.click(preview.getByRole('button', { name: ui[15] }));

  fireEvent.click(screen.getByRole('button', { name: ui[9] }));
  const dialog = within(screen.getByRole('dialog', { name: ui[0], exact: true }));
  expect(await dialog.findByText(ui[2])).toBeVisible();
  const candidate = dialog.getByRole('button', { name: ui[7].replace('{category}', contentPhotoCategoryLabel(language, 'interior')) });
  fireEvent.click(candidate);
  expect(await dialog.findByRole('alert')).toHaveTextContent(language === 'ru' ? 'Ошибка сохранения' : ui[18]);
  fail = false;
  fireEvent.click(candidate);
  await waitFor(() => expect(screen.queryByRole('dialog', { name: ui[0], exact: true })).not.toBeInTheDocument());
  expect(vi.mocked(newAuth.makeRequest).mock.calls.some(([path]) => path.endsWith('/analyze'))).toBe(false);
});
