import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import Login from './Login';
import { loginCopyFor } from '@/i18n/loginCopy';
import { loginFailureCopy } from '@/i18n/loginFailureCopy';
import { newAuth } from '@/lib/auth_new';
import type { Language } from '@/i18n/LanguageContext.logic';

const locale = vi.hoisted(() => ({ language: 'es' }));

vi.mock('@/components/Footer', () => ({ default: () => null }));
vi.mock('@/i18n/LanguageContext.logic', () => ({
  useLanguage: () => ({ language: locale.language }),
}));
vi.mock('@/lib/auth_new', () => ({
  newAuth: {
    signIn: vi.fn(),
    makeRequest: vi.fn(),
  },
}));

describe('Login Spanish localization', () => {
  it('renders the registration form in Spanish when Spanish is selected', () => {
    render(
      <MemoryRouter initialEntries={['/login?tab=register']}>
        <Login />
      </MemoryRouter>,
    );

    expect(screen.getByRole('button', { name: 'Registro' })).toBeVisible();
    expect(screen.getByText('Datos personales')).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toBeVisible();
    expect(screen.getByLabelText('Contraseña *')).toBeVisible();
    expect(screen.getByText('Datos del negocio')).toBeVisible();
    expect(screen.getByLabelText('Nombre del negocio *')).toBeVisible();
    expect(screen.getByLabelText('Dirección *')).toBeVisible();
    expect(screen.getByLabelText('Ciudad *')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Registrarse' })).toBeDisabled();

    expect(screen.queryByRole('button', { name: 'Register' })).not.toBeInTheDocument();
    expect(screen.queryByText('Personal details')).not.toBeInTheDocument();
  });
});

const languages: Language[] = ['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'];

it.each(languages)('localizes invalid credentials in %s', async (language) => {
  locale.language = language;
  vi.mocked(newAuth.signIn).mockResolvedValueOnce({ user: null, error: 'Неверный пароль' });
  const copy = loginCopyFor(language);
  render(<MemoryRouter initialEntries={['/login']}><Login /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText(copy.email), { target: { value: 'test@example.com' } });
  fireEvent.change(screen.getByLabelText(copy.password), { target: { value: 'invalid-password' } });
  fireEvent.submit(screen.getByLabelText(copy.password).closest('form')!);
  expect(await screen.findByText(loginFailureCopy[language][0])).toBeVisible();
});
