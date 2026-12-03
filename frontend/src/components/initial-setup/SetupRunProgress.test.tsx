import '@testing-library/jest-dom/vitest';
import { render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SetupRunProgress, setupRunState, type SetupRunState } from './SetupRunProgress';

const source: SetupRunState['sources'][number] = {
  key: 'first-source', kind: 'map', provider: 'yandex', status: 'running', competitor: false,
};
const reading: SetupRunState = {
  started: true, saved: false, seo_prepared: false, seo_dirty: false, draft_ready: false,
  draft_status: 'queued', sources: [source], services: [], category_keywords: [], facts: [],
};

it('updates one progress list as sources, draft and photos complete', () => {
  const view = render(<SetupRunProgress state={reading} />);
  const progress = screen.getByRole('list', { name: 'Ход первичной настройки' });
  const active = () => progress.querySelector('[aria-current="step"]');
  expect(active()).toHaveTextContent('Яндекс Карты');
  expect(active()?.querySelector('svg')).toHaveClass('motion-safe:animate-spin');
  expect(within(progress).queryByText(/Готовим каталог|Проверяем фотографии|Черновик готов/)).not.toBeInTheDocument();

  const drafting: SetupRunState = { ...reading, sources: [{ ...source, status: 'ready' }], draft_status: 'running' };
  view.rerender(<SetupRunProgress state={drafting} />);
  expect(screen.getByRole('list', { name: 'Ход первичной настройки' })).toBe(progress);
  expect(active()).toHaveTextContent('Готовим каталог услуг');
  expect(within(progress).getByText('Источник прочитан')).toBeVisible();

  const photos: SetupRunState = {
    ...drafting, draft_status: null, draft_ready: true, seo_prepared: true,
    services: [{ keywords: [{ text: 'кузовной ремонт' }] }],
    category_keywords: [{ text: 'Кузовной ремонт' }, { text: 'покраска' }],
    facts: [{}], photo_report: { status: 'running' },
  };
  view.rerender(<SetupRunProgress state={photos} />);
  expect(active()).toHaveTextContent('Проверяем фотографии');
  expect(within(progress).getByText('Подготовили услуги · 1')).toBeVisible();
  expect(within(progress).getByText('Подобрали поисковые запросы · 2')).toBeVisible();
  expect(within(progress).queryByText('Черновик готов к проверке')).not.toBeInTheDocument();

  view.rerender(<SetupRunProgress state={{ ...photos, photo_report: { status: 'ready' } }} />);
  expect(active()).toBeNull();
  expect(within(progress).getByText('Черновик готов к проверке')).toBeVisible();
});

it('shows the reason at the failed source and keeps the draft out of review', () => {
  const blocked: SetupRunState = {
    ...reading, draft_status: 'needs_source', seo_prepared: true,
    sources: [{ ...source, status: 'unavailable', note: 'Чтение прервано. Можно повторить.' }],
  };
  render(<SetupRunProgress state={blocked} />);
  const row = screen.getByText('Яндекс Карты').closest('li');
  expect(row).toHaveTextContent('Чтение прервано. Можно повторить.');
  expect(row?.querySelector('svg')).not.toHaveClass('motion-safe:animate-spin');
  expect(screen.queryByText('Черновик готов к проверке')).not.toBeInTheDocument();
  expect(setupRunState(blocked).review).toBe(false);
});
