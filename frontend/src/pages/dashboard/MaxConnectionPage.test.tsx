import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { newAuth } from '@/lib/auth_new';
import MaxConnectionPage from './MaxConnectionPage';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));

it('shows the connection code and request failure in Spanish', async () => {
  const request = vi.mocked(newAuth.makeRequest);
  request.mockResolvedValueOnce({ connection: null });
  request.mockResolvedValueOnce({ code: '123456', expires_in: 600 });
  request.mockRejectedValueOnce(new Error('Ошибка сервера'));
  window.localStorage.setItem('language', 'es');

  try {
    render(<LanguageProvider><MemoryRouter>
      <Routes>
        <Route element={<Outlet context={{}} />}>
          <Route index element={<MaxConnectionPage />} />
        </Route>
      </Routes>
    </MemoryRouter></LanguageProvider>);

    fireEvent.click(await screen.findByRole('button', { name: 'Obtener código de conexión' }));
    expect(await screen.findByRole('textbox', { name: 'Código de un solo uso de MAX' })).toHaveValue('123456');
    fireEvent.click(screen.getByRole('button', { name: 'Obtener otro código' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('No se ha podido completar la acción.');
  } finally {
    window.localStorage.removeItem('language');
  }
});
