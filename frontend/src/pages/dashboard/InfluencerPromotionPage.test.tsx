import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { newAuth } from '@/lib/auth_new';
import { InfluencerPromotionPage } from './InfluencerPromotionPage';

vi.mock('@/lib/auth_new', () => ({
  newAuth: {
    makeRequest: vi.fn(),
  },
}));

const emptyOverview = {
  overview: {
    feature_state: { discovery: true, outreach: true, metrics: true },
    latest_search: null,
    campaigns: [],
    collaborations: [],
    metrics: {},
    next_action: 'Запустить первый поиск локальных авторов',
  },
};

const DashboardContext = () => (
  <Outlet context={{
    currentBusinessId: 'business-1',
    currentBusiness: {
      creator_promotion_available: true,
      city: 'Санкт-Петербург',
      name: 'Органика',
    },
  }} />
);

const renderPage = (entry = '/dashboard/promotion/influencers', language: Language = 'ru') => render(
  <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
  <MemoryRouter initialEntries={[entry]}>
    <Routes>
      <Route element={<DashboardContext />}>
        <Route path="/dashboard/promotion/influencers" element={<InfluencerPromotionPage />} />
        <Route path="/dashboard/influencers/operations" element={<InfluencerPromotionPage />} />
      </Route>
    </Routes>
  </MemoryRouter>
  </LanguageContext.Provider>,
);

describe('InfluencerPromotionPage accessibility states', () => {
  beforeEach(() => {
    vi.mocked(newAuth.makeRequest).mockReset();
    vi.mocked(newAuth.makeRequest).mockResolvedValue(emptyOverview);
  });

  it('renders a useful empty state and exposes the workspace as keyboard tabs', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Подходящих авторов ещё не искали' })).toBeInTheDocument();
    const searchTab = screen.getByRole('tab', { name: 'Поиск' });
    const campaignTab = screen.getByRole('tab', { name: 'Кампании' });
    expect(searchTab).toHaveAttribute('aria-selected', 'true');
    expect(searchTab).toHaveAttribute('aria-controls', 'influencer-panel-search');

    searchTab.focus();
    await user.keyboard('{ArrowRight}');

    expect(campaignTab).toHaveFocus();
    expect(campaignTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('heading', { name: 'Кампаний пока нет' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Перейти к поиску' })).toBeInTheDocument();
  });

  it('renders the next step and keyboard navigation in Spanish', async () => {
    const user = userEvent.setup();
    renderPage('/dashboard/influencers/operations', 'es');

    expect(await screen.findByRole('heading', { name: 'Creadores locales' })).toBeInTheDocument();
    expect(screen.getByText('Inicia tu primera búsqueda de creadores locales')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: '¿A quién quieres encontrar?' })).toBeInTheDocument();
    expect(screen.getByLabelText('Barrio o estación de metro')).toHaveAttribute('placeholder', 'Lavapiés o estación de Embajadores');
    await user.click(screen.getByRole('button', { name: 'Más filtros' }));
    expect(screen.getByLabelText('Presupuesto máximo (RUB)')).toBeInTheDocument();
    const searchTab = screen.getByRole('tab', { name: 'Buscar' });
    searchTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Campañas' })).toHaveFocus();
  });

  it('offers a retry after an overview loading error', async () => {
    const user = userEvent.setup();
    vi.mocked(newAuth.makeRequest)
      .mockRejectedValueOnce(new Error('Сервис временно недоступен'))
      .mockResolvedValueOnce(emptyOverview);
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Сервис временно недоступен');
    await user.click(screen.getByRole('button', { name: 'Повторить' }));

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Подходящих авторов ещё не искали' })).toBeInTheDocument();
    expect(newAuth.makeRequest).toHaveBeenCalledTimes(2);
  });

  it('places manual channel entry above filters and allows saving before search', async () => {
    const user = userEvent.setup();
    renderPage();

    const quickAddHeading = await screen.findByRole('heading', { name: 'Уже знаете подходящего автора?' });
    const filterHeading = screen.getByRole('heading', { name: 'Кого нужно найти' });
    expect(quickAddHeading.compareDocumentPosition(filterHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText('Добавьте публичную ссылку. Перед отправкой нужно будет проверить контакт.')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Имя автора или название канала'), 'Мамы Петербурга');
    await user.type(screen.getByPlaceholderText('https://t.me/…'), 'https://instagram.com/mamypeterburga');
    const addButton = screen.getByRole('button', { name: 'Добавить' });
    expect(addButton).toBeEnabled();
    vi.mocked(newAuth.makeRequest).mockClear();
    await user.click(addButton);

    await waitFor(() => expect(newAuth.makeRequest).toHaveBeenCalled());
    const addCall = vi.mocked(newAuth.makeRequest).mock.calls.find(([path]) => path === '/promotion/influencers/creators/manual');
    const requestBody = addCall?.[1]?.body;
    if (typeof requestBody !== 'string') throw new Error('Manual creator request body was not serialized');
    expect(JSON.parse(requestBody)).toMatchObject({
      business_id: 'business-1',
      display_name: 'Мамы Петербурга',
      url: 'https://instagram.com/mamypeterburga',
    });
  });

  it('sends structured local filters when launching discovery', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('heading', { name: 'Подходящих авторов ещё не искали' });
    vi.mocked(newAuth.makeRequest).mockClear();

    await user.type(screen.getByLabelText('Район или метро'), 'Выборгский');
    await user.type(screen.getByLabelText('Аудитория'), 'родители');
    await user.click(screen.getByRole('button', { name: 'Уточнить площадки и формат' }));
    await user.selectOptions(screen.getByLabelText('Подача'), 'reviews');
    await user.selectOptions(screen.getByLabelText('Канал'), 'instagram');
    await user.clear(screen.getByLabelText('Сколько кандидатов'));
    await user.type(screen.getByLabelText('Сколько кандидатов'), '30');
    await user.type(screen.getByLabelText('Минимум подписчиков'), '500');
    await user.type(screen.getByLabelText('Максимум подписчиков'), '10000');
    await user.click(screen.getByRole('button', { name: 'Запустить поиск' }));

    await waitFor(() => expect(newAuth.makeRequest).toHaveBeenCalled());
    const searchCall = vi.mocked(newAuth.makeRequest).mock.calls.find(([path]) => path === '/promotion/influencers/searches');
    const requestBody = searchCall?.[1]?.body;
    if (typeof requestBody !== 'string') throw new Error('Search request body was not serialized');
    const payload = JSON.parse(requestBody);
    expect(payload.brief).toMatchObject({
      city: 'Санкт-Петербург',
      area: 'Выборгский',
      audience: 'родители',
      content_styles: ['reviews'],
      platforms: ['instagram'],
      result_limit: 30,
      audience_min: 500,
      audience_max: 10000,
      contact_required: true,
    });
  });

  it('shows a completed search with no matches in Spanish', async () => {
    const user = userEvent.setup();
    vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
      if (path === '/promotion/influencers/searches') {
        return { search: { id: 'search-1', status: 'ready', results: [] } };
      }
      return emptyOverview;
    });
    renderPage('/dashboard/influencers/operations', 'es');
    expect(await screen.findByRole('heading', { name: 'Todavía no has buscado creadores' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Iniciar búsqueda' }));
    expect(await screen.findByRole('heading', { name: 'Ningún perfil coincide con estos filtros' })).toBeInTheDocument();
  });

  it('renders a localized overview failure when the server returns a Russian error', async () => {
    vi.mocked(newAuth.makeRequest).mockRejectedValueOnce(new Error('Сервис временно недоступен'));
    renderPage('/dashboard/influencers/operations', 'es');
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar el espacio de creadores locales.');
  });

  it('rejects an inverted audience range before starting discovery', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('heading', { name: 'Подходящих авторов ещё не искали' });
    vi.mocked(newAuth.makeRequest).mockClear();

    await user.type(screen.getByLabelText('Минимум подписчиков'), '10000');
    await user.type(screen.getByLabelText('Максимум подписчиков'), '500');
    await user.click(screen.getByRole('button', { name: 'Запустить поиск' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Минимальная аудитория не может быть больше максимальной.');
    expect(vi.mocked(newAuth.makeRequest)).not.toHaveBeenCalledWith('/promotion/influencers/searches', expect.anything());
  });

  it('prioritizes a reviewable first batch instead of rendering the whole catalog', async () => {
    const user = userEvent.setup();
    const results = Array.from({ length: 31 }, (_, index) => ({
      id: `result-${index}`,
      creator_profile_id: `creator-${index}`,
      display_name: `Автор ${index + 1}`,
      result_group: 'needs_review',
      shortlist_status: index === 30 ? 'shortlisted' : 'suggested',
      score: index,
      platform: index === 30 ? 'instagram' : 'telegram',
      public_metrics: index === 30 ? { followers: 12500 } : {},
      reasons: ['Публичные данные требуют проверки'],
    }));
    vi.mocked(newAuth.makeRequest).mockImplementation(async (path) => {
      if (path.startsWith('/promotion/influencers/overview')) {
        return { ...emptyOverview, overview: { ...emptyOverview.overview, latest_search: { id: 'search-1' } } };
      }
      return { search: { id: 'search-1', status: 'ready', results } };
    });
    renderPage();

    const candidateHeading = await screen.findByRole('heading', { name: 'Автор 31' });
    expect(candidateHeading.closest('article')).toHaveTextContent('Канал: Instagram');
    expect(candidateHeading.closest('article')).toHaveTextContent(/Аудитория: 12\s500/);
    expect(screen.getByRole('heading', { name: 'Кандидаты' }).parentElement).toHaveTextContent('30 из 31');
    expect(screen.getAllByRole('article')).toHaveLength(30);

    await user.click(screen.getByRole('button', { name: 'Показать ещё 1' }));

    expect(screen.getAllByRole('article')).toHaveLength(31);
  });

  it('shows localized creator card controls and verification in Spanish', async () => {
    vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
      if (path.startsWith('/promotion/influencers/overview')) {
        return { overview: { ...emptyOverview.overview, latest_search: { id: 'search-es' } } };
      }
      return { search: { id: 'search-es', status: 'ready', results: [{
        id: 'creator-es', display_name: 'Barrio vivo', platform: 'website',
        canonical_url: 'https://example.com/', channel_verification_status: 'verified',
        primary_topic: 'food_cafes', content_styles: ['news_and_information', 'reviews'],
        reasons: ['Есть публичный контент про район «Lavapiés»', 'Найден публичный способ связи', 'Проанализировано публикаций: 12500', 'Texto de la fuente'],
        channel_verification_note: 'Публичная идентичность подтверждена',
      }] } };
    });
    renderPage('/dashboard/influencers/operations', 'es');
    expect(await screen.findByRole('heading', { name: 'Candidatos' })).toBeInTheDocument();
    expect(screen.getByText('Sitio web')).toBeInTheDocument();
    expect(screen.getByText('cafeterías y gastronomía')).toBeInTheDocument();
    expect(screen.getByText('noticias e información')).toBeInTheDocument();
    expect(screen.getByText('Reseñas de lugares')).toBeInTheDocument();
    expect(screen.getByText('Fuente: Verificada · Se ha confirmado el perfil público')).toBeInTheDocument();
    expect(screen.getByText('Hay publicaciones públicas sobre Lavapiés')).toBeInTheDocument();
    expect(screen.getByText('Hay un contacto público')).toBeInTheDocument();
    expect(screen.getByText('Publicaciones analizadas: 12.500')).toBeInTheDocument();
    expect(screen.getByText('Texto de la fuente')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir fuente: Barrio vivo' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Añadir a la preselección: Barrio vivo' })).toBeInTheDocument();
  });

  it('shows a read-only personalized invitation before campaign approval', async () => {
    const user = userEvent.setup();
    vi.mocked(newAuth.makeRequest).mockImplementation(async (path) => {
      if (path.startsWith('/promotion/influencers/overview')) {
        return {
          overview: {
            ...emptyOverview.overview,
            campaigns: [{
              id: 'campaign-1',
              title: 'Локальное продвижение · Органика',
              goal: 'Получить обращения',
              status: 'draft',
              candidates: [{ id: 'candidate-1', display_name: 'Локальный автор', platform: 'telegram' }],
            }],
          },
        };
      }
      if (path.startsWith('/promotion/influencers/campaigns/campaign-1/candidates/candidate-1/outreach-preview')) {
        return {
          preview: {
            display_name: 'Локальный автор',
            message: 'Здравствуйте!\n\nВидим, что вы рассказываете о локальном wellness.',
            personalization: { summary: 'Публичный профиль посвящён локальному wellness', source_url: 'https://example.test/evidence' },
            contact: { status: 'public_unverified', value: '@local_author' },
            terms_review: { missing: ['бюджет или бартер', 'сроки', 'права на материал'] },
            requires_campaign_approval: true,
          },
        };
      }
      if (path.startsWith('/promotion/influencers/campaigns/campaign-1/candidates/candidate-1/confirm-contact')) {
        return {
          preview: {
            display_name: 'Локальный автор',
            message: 'Здравствуйте!',
            contact: { status: 'confirmed', value: '@local_author' },
            terms_review: { missing: ['бюджет или бартер', 'сроки', 'права на материал'] },
          },
        };
      }
      return {};
    });
    renderPage('/dashboard/influencers/operations', 'es');
    await screen.findByRole('heading', { name: 'Todavía no has buscado creadores' });
    await user.click(screen.getByRole('tab', { name: 'Campañas' }));

    expect(screen.getByRole('button', { name: 'Preparar contacto: Локальный автор' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Borrador de invitación: Локальный автор' }));

    expect(await screen.findByText(/локальном wellness/)).toBeInTheDocument();
    expect(screen.getByText(/titularidad sin verificar/)).toBeInTheDocument();
    expect(screen.getByText(/presupuesto o intercambio, Plazos, Derechos de uso/)).toBeInTheDocument();
    const confirmButton = screen.getByRole('button', { name: 'Verificar contacto' });
    expect(confirmButton).toBeDisabled();
    await user.click(screen.getByRole('checkbox'));
    await user.click(confirmButton);
    expect(await screen.findByText('Contacto verificado')).toBeInTheDocument();
    expect(screen.getByText('Contacto verificado. Puedes revisar el mensaje antes de enviarlo.')).toBeInTheDocument();
  });

  it('prefills safe timing and rights without inventing a budget', async () => {
    const user = userEvent.setup();
    vi.mocked(newAuth.makeRequest).mockResolvedValue({
      overview: {
        ...emptyOverview.overview,
        campaigns: [{
          id: 'campaign-eur',
          title: 'Riderra Tallinn',
          goal: 'Проверить бронирования',
          status: 'draft',
          budget: { maximum: 500, currency: 'EUR' },
          candidates: [],
        }],
      },
    });
    renderPage('/dashboard/influencers/operations', 'es');
    await screen.findByRole('heading', { name: 'Todavía no has buscado creadores' });
    await user.click(screen.getByRole('tab', { name: 'Campañas' }));
    await user.click(screen.getByRole('button', { name: 'Editar condiciones' }));

    expect(screen.getByLabelText('Moneda del presupuesto')).toHaveValue('EUR');
    expect(screen.getByLabelText('Presupuesto máximo')).toHaveValue('500');
    await user.click(screen.getByRole('button', { name: 'Usar condiciones sugeridas' }));
    expect(screen.getByDisplayValue(/14 días tras el acuerdo/)).toBeInTheDocument();
    expect(screen.getByDisplayValue(/90 días con mención al creador/)).toBeInTheDocument();
    expect(screen.getByLabelText('Presupuesto máximo')).toHaveValue('500');
  });

  it('shows campaign metrics and explains missing cost data in Spanish', async () => {
    const user = userEvent.setup();
    vi.mocked(newAuth.makeRequest).mockResolvedValue({
      overview: {
        ...emptyOverview.overview,
        metrics: { reach: 12500, confirmed_revenue: 500, disclaimer: 'Текст сервера' },
      },
    });
    renderPage('/dashboard/influencers/operations', 'es');
    await user.click(await screen.findByRole('tab', { name: 'Resultados' }));
    expect(await screen.findByRole('heading', { name: 'Rendimiento de las campañas' })).toBeInTheDocument();
    expect(screen.getByText('12.500')).toBeInTheDocument();
    expect(screen.getByText('500 ₽')).toBeInTheDocument();
    expect(screen.getByText(/Todavía faltan datos/)).toBeInTheDocument();
    expect(screen.queryByText('Текст сервера')).not.toBeInTheDocument();
  });

  it('opens and focuses the exact collaboration from a Today deep link', async () => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({
      overview: { ...emptyOverview.overview, collaborations: [{ id: 'collaboration-42', display_name: 'Автор из ссылки', status: 'replied', campaign_title: 'Осенний запуск' }] },
    });
    renderPage('/dashboard/influencers/operations?section=collaborations&collaboration_id=collaboration-42&business_id=business-1', 'es');
    const collaboration = await screen.findByLabelText('Colaboración: Автор из ссылки');
    expect(collaboration).toHaveAttribute('id', 'collaboration-collaboration-42');
    expect(collaboration.className).toContain('ring-2');
    expect(screen.getByText('Respuesta recibida')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Empezar a negociar' })).toBeInTheDocument();
  });

  it('localizes publication fields and scheduled measurements in Spanish', async () => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({
      overview: {
        ...emptyOverview.overview,
        collaborations: [{
          id: 'collaboration-1', display_name: 'Barrio vivo', status: 'published',
          deliverables: [{
            id: 'post-1', platform: 'instagram', deliverable_type: 'post',
            verification_status: 'verified', measurement_checkpoints: [{ checkpoint: '7d', status: 'pending' }],
          }],
        }],
      },
    });
    renderPage('/dashboard/influencers/operations?section=collaborations', 'es');
    expect(await screen.findByText('Estadísticas de la publicación')).toBeInTheDocument();
    expect(screen.getByText('Instagram · Publicación')).toBeInTheDocument();
    const checkpoint = screen.getByRole('button', { name: '7 días' });
    expect(checkpoint).toBeEnabled();
    expect(screen.getByLabelText('Formato del contenido')).toHaveValue('post');
    expect(screen.getByLabelText('Enlace de la publicación')).toHaveAttribute('placeholder', 'Puedes añadir el enlace más tarde');
    const metricsPath = '/promotion/influencers/deliverables/post-1/metrics';
    const overviewResponse = await vi.mocked(newAuth.makeRequest)('/promotion/influencers/overview');
    let failures = 1;
    vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
      if (path === metricsPath && failures-- > 0) throw new Error('Внутренняя ошибка');
      return overviewResponse;
    });
    const user = userEvent.setup();
    await user.click(checkpoint);
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron guardar las estadísticas.');
    await user.click(checkpoint);
    expect(await screen.findByText('La medición de 7 días se guardó como dato aportado por el negocio.')).toBeInTheDocument();
  });

  const localeChecks: [Language, string, string, string, string][] = [
    ['ru', 'Статистика размещения', 'Ссылка на публикацию', 'Результаты', 'Эффективность кампаний'],
    ['en', 'Post performance', 'Publication URL', 'Results', 'Campaign performance'],
    ['es', 'Estadísticas de la publicación', 'Enlace de la publicación', 'Resultados', 'Rendimiento de las campañas'],
    ['fr', 'Statistiques de la publication', 'Lien de la publication', 'Résultats', 'Résultats des campagnes'],
    ['de', 'Beitragsstatistik', 'Link zum Beitrag', 'Ergebnisse', 'Kampagnenergebnisse'],
    ['el', 'Στατιστικά δημοσίευσης', 'Σύνδεσμος δημοσίευσης', 'Αποτελέσματα', 'Απόδοση καμπανιών'],
    ['tr', 'Paylaşım istatistikleri', 'Yayın bağlantısı', 'Sonuçlar', 'Kampanya performansı'],
    ['ar', 'إحصاءات المنشور', 'رابط المنشور', 'النتائج', 'أداء الحملات'],
    ['th', 'สถิติโพสต์', 'ลิงก์โพสต์', 'ผลลัพธ์', 'ผลการทำแคมเปญ'],
    ['hy', 'Հրապարակման վիճակագրություն', 'Հրապարակման հղում', 'Արդյունքներ', 'Արշավների արդյունքները'],
    ['ha', 'Ƙididdigar wallafawa', 'Mahaɗin wallafawa', 'Sakamako', 'Sakamakon kamfen'],
    ['kk', 'Жарияланым статистикасы', 'Жарияланым сілтемесі', 'Нәтижелер', 'Науқан нәтижелері'],
  ];

  it.each(localeChecks)('renders publication and results in %s', async (language, stats, publication, results, performance) => {
    const user = userEvent.setup();
    vi.mocked(newAuth.makeRequest).mockResolvedValue({
      overview: {
        ...emptyOverview.overview,
        collaborations: [{
          id: 'collaboration-1', display_name: 'Studio One', status: 'published',
          deliverables: [{
            id: 'publication-1', platform: 'instagram', deliverable_type: 'post',
            verification_status: 'verified',
          }],
        }],
      },
    });
    renderPage('/dashboard/influencers/operations?section=collaborations', language);
    expect(await screen.findByText(stats)).toBeVisible();
    expect(screen.getByLabelText(publication)).toBeVisible();
    await user.click(screen.getByRole('tab', { name: results }));
    expect(screen.getByRole('heading', { name: performance })).toBeVisible();
  });

  it('explains when a collaboration deep link is not available in this business', async () => {
    renderPage('/dashboard/influencers/operations?section=collaborations&collaboration_id=missing&business_id=business-1');
    expect(await screen.findByRole('alert')).toHaveTextContent('Коллаборация из ссылки недоступна');
  });
});
