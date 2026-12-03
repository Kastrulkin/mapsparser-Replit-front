import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SetupRunProgress, type SetupProgressSource, type SetupRunState } from './SetupRunProgress';

const card: SetupProgressSource = {
  key: 'card', url: 'https://yandex.ru/maps/org/example/42', kind: 'map',
  provider: 'yandex', status: 'running', competitor: false, service_count: 0,
};
const site: SetupProgressSource = {
  key: 'site', url: 'https://example.org/', kind: 'website',
  provider: 'website', status: 'queued', competitor: false, service_count: 0, found_on: card.url,
};
const base: SetupRunState = {
  started: true, saved: false, seo_prepared: false, seo_dirty: false,
  sources: [], services: [], category_keywords: [], facts: [], profile_choices: [],
};
const actions = (source: SetupProgressSource) => <a href={source.url}>Открыть источник</a>;

describe('setup chat replies', () => {
  it('reveals results only when a source has been read and keeps earlier replies visible', () => {
    const { rerender } = render(<SetupRunProgress state={{ ...base, sources: [site, card] }} sourceActions={actions} />);
    expect(screen.getByText('Читаем карточку на картах…')).toBeVisible();
    expect(screen.queryByText('Читаем сайт…')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();

    const readCard = { ...card, status: 'ready', checked_at: '2026-12-03T16:00:00Z',
      service_count: 60, name: 'Тиромед', working_hours: 'Пн–Пт 08:00–20:00' };
    rerender(<SetupRunProgress state={{ ...base, sources: [{ ...site, status: 'running' }, readCard],
      profile_choices: [{ url: card.url, field: 'address', text: 'Удмуртская, 257' }],
    }} sourceActions={actions} />);
    expect(screen.getByText(/Тиромед · 60 услуг · Удмуртская, 257 · Часы работы/)).toBeVisible();
    expect(screen.getByText('Читаем сайт…')).toBeVisible();

    rerender(<SetupRunProgress state={{ ...base, sources: [{ ...site, status: 'ready',
      website_audit: { status: 'ready' }, checked_at: '2026-12-03T16:00:30Z' }, readCard] }} sourceActions={actions} />);
    expect(screen.getAllByRole('link').map(link => link.getAttribute('href'))).toEqual([card.url, site.url]);
    expect(screen.getByText('Нашли сайт example.org')).toBeVisible();
    expect(screen.getByText('Проверили SEO сайта.')).toBeVisible();
    expect(screen.queryByText('Читаем сайт…')).toBeNull();
  });

  it('keeps a failed source separate from an already read source', () => {
    render(<SetupRunProgress state={{ ...base, sources: [
      { ...card, status: 'unavailable', note: 'Площадка не отдала карточку.' },
      { ...site, status: 'ready' },
    ] }} sourceActions={actions} />);
    expect(screen.getByText('Площадка не отдала карточку.')).toBeVisible();
    expect(screen.getByText('Нашли сайт example.org')).toBeVisible();
    expect(screen.queryByRole('status')).toBeNull();
  });
});
