import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PolloStudio } from './PolloStudio';
vi.mock('@/components/operator/OperatorVoice.logic', () => ({ voiceHeaders: () => ({}) }));
const fetcher = vi.fn();
const preset = { id: 'prompt', title: 'Видео по описанию', group: 'Быстрое видео', description: 'Опишите, что происходит в кадре.', type: 'text2video' };
const draft = { title: 'Сохранённый ролик', preset: 'prompt', brief: 'Описание', format: '9:16', duration: 5, resolution: '720p', model: { brand: 'test', model: 'test', type: 'text2video' }, scenes: [], narration: '', music: '', source_url: '', recipe: '', subtitles: true };
const project = { id: 'one', version: 1, status: 'draft', draft, updated_at: '2026-12-11T12:00:00Z' };
const listing = { projects: [project], limits: { enabled: true, monthly_credits: 1000, available_credits: 1000, remaining: 1000, spent: 0, running: 0, parallel_limit: 1, draft_limit: 50, drafts: 1, version: 1 }, photos: [], models: [draft.model], presets: [preset], recipes: [], service_connected: true, can_edit: true, is_admin: false, execution_enabled: false, markup: 4 };
function response(body: unknown, status = 200) { return Promise.resolve(new Response(JSON.stringify(body), { status })); }
function view(id = 'biz') { return <MemoryRouter><PolloStudio businessId={id} /></MemoryRouter>; }
beforeEach(() => { vi.stubGlobal('fetch', fetcher); fetcher.mockReset(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe('Pollo studio governed preparation', () => {
  it('keeps existing projects visible without suggesting an unavailable paid action', async () => {
    fetcher.mockImplementation(() => response({ ...listing, can_edit: true, limits: { ...listing.limits, enabled: false } }));
    render(view());
    await screen.findByText(/создание видео выключено/);
    expect(screen.getByText('Сохранённый ролик')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Создать видео' })).not.toBeInTheDocument();
    expect(screen.queryByText('Что будем снимать?')).not.toBeInTheDocument();
  });
  it('opens durable projects, shows a partial quote and blocks paid generation', async () => {
    fetcher.mockImplementation((url: string) => response(url.includes('/estimate') ? { credits: 24, within_limits: true, complete: false, excludes: ['Озвучка', 'Монтаж и экспорт'], pricing_source: 'test', expires_at: '2026-12-11T18:00:00Z' } : url.includes('/projects/') ? project : listing));
    render(view()); await screen.findByText('Сохранённый ролик');
    expect(screen.queryByText('Настройки сервиса · только администратор LocalOS')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Открыть проект' }));
    await screen.findByDisplayValue('Сохранённый ролик');
    fireEvent.click(screen.getByRole('button', { name: /4\s*Проверка/ }));
    fireEvent.click(screen.getByText('Отдельный расчёт первой сцены'));
    fireEvent.click(screen.getByRole('button', { name: 'Рассчитать первую сцену без генерации' }));
    await screen.findByText('Первая визуальная сцена: 24 кредитов LocalOS');
    expect(screen.getByRole('button', { name: 'Создание выключено на этом стенде' })).toBeDisabled();
    expect(screen.getByText('Не включены: Озвучка, Монтаж и экспорт.')).toBeInTheDocument();
    expect(fetcher.mock.calls.some(v => String(v[0]).includes('/confirm'))).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /2\s*Задание/ }));
    fireEvent.change(screen.getByLabelText('Название проекта'), { target: { value: 'Изменённый ролик' } });
    fireEvent.click(screen.getByRole('button', { name: /4\s*Проверка/ }));
    expect(screen.queryByText('Первая визуальная сцена: 24 кредитов LocalOS')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Рассчитать первую сцену без генерации' })).toBeDisabled();
  });
  it('clears the previous tenant immediately and ignores its late response', async () => {
    let old: (value: Response) => void = () => {};
    fetcher.mockImplementation((url: string) => url.includes('business_id=old') ? new Promise<Response>(resolve => { old = resolve; }) : response({ ...listing, projects: [] }));
    const result = render(view('old')); result.rerender(view('new'));
    await screen.findByText('Начните с описания или своей фотографии');
    old(new Response(JSON.stringify(listing)));
    await waitFor(() => expect(screen.queryByText('Сохранённый ролик')).not.toBeInTheDocument());
  });
  it('removes private data after the server revokes access', async () => {
    fetcher.mockImplementation((url: string) => response(url.includes('/projects/') ? { error: 'Нет доступа' } : listing, url.includes('/projects/') ? 403 : 200));
    render(view()); await screen.findByText('Сохранённый ролик');
    fireEvent.click(screen.getByRole('button', { name: 'Открыть проект' }));
    await screen.findByText('Нет доступа');
    expect(screen.queryByText('Сохранённый ролик')).not.toBeInTheDocument();
  });
  it('saves a real draft request without sending a generation', async () => {
    fetcher.mockImplementation((url: string) => response(url.endsWith('/projects') ? project : { ...listing, projects: [] }));
    render(view()); await screen.findByText('Начните с описания или своей фотографии');
    fireEvent.click(screen.getByRole('button', { name: 'Создать видео' }));
    fireEvent.click(screen.getByRole('button', { name: 'Далее' }));
    fireEvent.change(screen.getByLabelText('Название проекта'), { target: { value: 'Новый ролик' } });
    fireEvent.change(screen.getByLabelText('Что должно получиться'), { target: { value: 'Полный собственный текст' } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить проект' }));
    await screen.findByText('Проект сохранён. Генерация не запускалась.');
    const call = fetcher.mock.calls.find(v => String(v[0]).endsWith('/projects'));
    expect(JSON.parse(call?.[1].body || '{}')).toMatchObject({ business_id: 'biz', draft: { title: 'Новый ролик', brief: 'Полный собственный текст' } });
    expect(fetcher.mock.calls.some(v => /generate|confirm/.test(String(v[0])))).toBe(false);
  });
  it('requires explicit full-plan consent, polls the job and exposes the saved MP4', async () => {
    let confirmed = false;
    const full = { complete: true, credits: 24, quote_hash: 'approved-plan', service_can_cover: true, excludes: [], pricing_source: 'fixture', expires_at: '2027-01-01T00:00:00Z' };
    fetcher.mockImplementation((url: string) => {
      if (url.includes('/file-access')) return response({ url: '/private-video?ticket=test', thumbnail_url: '/private-thumb?ticket=test', subtitles_url: '/private.srt?ticket=test' });
      if (url.includes('/plan')) return response(full);
      if (url.includes('/confirm')) { confirmed = true; return response({ ...project, status: 'queued', execution_mode: 'fixture' }); }
      if (url.includes('/projects/')) return response(confirmed ? { ...project, status: 'ready', file_available: true, file_version: 'file-hash', execution_mode: 'fixture', duration_sec: 4 } : project);
      return response({ ...listing, execution_enabled: true, execution_mode: 'fixture' });
    });
    render(view()); await screen.findByText('Сохранённый ролик');
    fireEvent.click(screen.getByRole('button', { name: 'Открыть проект' }));
    await screen.findByDisplayValue('Сохранённый ролик');
    fireEvent.click(screen.getByRole('button', { name: /4\s*Проверка/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Рассчитать весь ролик' }));
    await screen.findByText('Весь ролик: 24 кредитов LocalOS');
    const launch = screen.getByRole('button', { name: 'Собрать тестовый MP4 без платных запросов' });
    expect(launch).toBeDisabled();
    expect(confirmed).toBe(false);
    fireEvent.click(screen.getByLabelText(/Я проверил сцены, реплики и стоимость/));
    fireEvent.click(launch);
    await screen.findByRole('link', { name: 'Скачать MP4' }, { timeout: 4000 });
    expect(screen.getByRole('link', { name: 'Скачать MP4' })).toHaveAttribute('href', '/private-video?ticket=test&download=1');
    expect(screen.queryByRole('navigation', { name: 'Этапы создания видео' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Рассчитать весь ролик' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Сохранить проект' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'К проектам' }));
    await screen.findByRole('heading', { name: 'Мои проекты' });
    expect(screen.getByText('Ваш баланс ·')).toBeInTheDocument();
    expect(fetcher.mock.calls.filter(v => String(v[0]).includes('/confirm'))).toHaveLength(1);
  });

  it('recovers a failed download link without restarting generation', async () => {
    let links = 0;
    fetcher.mockImplementation((url: string) => {
      if (url.includes('/file-access')) { links += 1; return links === 1 ? response({ error: 'Файл временно недоступен' }, 503) : response({ url: '/private?ticket=new', thumbnail_url: '' }); }
      if (url.includes('/projects/')) return response({ ...project, status: 'ready', file_available: true });
      return response(listing);
    });
    render(view()); await screen.findByText('Сохранённый ролик');
    fireEvent.click(screen.getByRole('button', { name: 'Открыть проект' }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByText('Проблема с воспроизведением или скачиванием?'));
    fireEvent.click(screen.getByRole('button', { name: 'Обновить ссылку на файл' }));
    await screen.findByRole('link', { name: 'Скачать MP4' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(fetcher.mock.calls.some(v => /confirm|generate/.test(String(v[0])))).toBe(false);
  });

});
