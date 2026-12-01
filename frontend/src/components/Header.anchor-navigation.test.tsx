import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import Header from './Header';

vi.stubGlobal('matchMedia', vi.fn(() => ({
  matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(),
})));

vi.mock('../lib/auth_new', () => ({
  newAuth: { signOut: vi.fn() },
}));

vi.mock('../i18n/LanguageContext.logic', () => ({
  useLanguage: () => ({
    language: 'ru',
    t: {
      header: {
        prices: 'Цены',
        login: 'Вход',
        tryFree: 'Посмотреть демо',
      },
    },
  }),
}));

vi.mock('./LanguageSwitcher', () => ({
  LanguageSwitcher: () => <div>Русский</div>,
}));

describe('Header agents navigation', () => {
  it('keeps login separate from the interactive demo', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <Header />
      </MemoryRouter>,
    );

    expect(screen.getAllByRole('link', { name: 'Вход' })[0]).toHaveAttribute('href', '/login?lang=ru');
    const demoLinks = screen.getAllByRole('link', { name: 'Посмотреть демо' });
    for (const link of demoLinks) {
      expect(link).toHaveAttribute('href', '/demo?lang=ru');
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('links to the work section and offers the same directions from material pages', () => {
    render(
      <MemoryRouter initialEntries={['/docs']}>
        <Header />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Как работаем' })).toHaveAttribute('href', '/?lang=ru#how-it-works');
    expect(screen.getByRole('button', { name: 'Направления' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Вопросы' })).toHaveAttribute('href', '/faq?lang=ru');
  });
  it('passes the language query to cases exactly once', () => {
    render(
      <MemoryRouter initialEntries={['/docs?lang=ru&utm_source=vk']}>
        <Header />
      </MemoryRouter>,
    );

    const casesLinks = screen.getAllByRole('link', { name: 'Кейсы' });
    expect(casesLinks[0]).toHaveAttribute('href', '/cases?lang=ru&utm_source=vk');
    expect(screen.getAllByRole('link', { name: 'Вход' })[0]).toHaveAttribute('href', '/login?lang=ru&utm_source=vk');
  });
});
