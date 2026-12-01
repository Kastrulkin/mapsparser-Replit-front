import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import MaxChannelConnection from './MaxChannelConnection';

const headers = () => ({});

it('shows a connected channel and a localized error in the Arabic interface', async () => {
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json({ connection: { display_name: 'Local Updates', external_id: '42' } }))
    .mockRejectedValueOnce(new Error('Ошибка сервера'));
  vi.stubGlobal('fetch', request);
  window.localStorage.setItem('language', 'ar');

  try {
    render(<LanguageProvider><MaxChannelConnection businessId="test-business" headers={headers} /></LanguageProvider>);
    expect(await screen.findByText('Local Updates')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('القناة المرتبطة');
    expect(screen.getByRole('textbox', { name: 'معرّف قناة MAX' })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'إلغاء ربط القناة' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('تعذّر إتمام الإجراء على القناة.');
    expect(screen.getByText('Local Updates')).toBeInTheDocument();
  } finally {
    vi.unstubAllGlobals();
    window.localStorage.removeItem('language');
  }
});
