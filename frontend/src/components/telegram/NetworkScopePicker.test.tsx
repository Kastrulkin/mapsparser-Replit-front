import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { NetworkScopePicker } from '@/pages/TelegramControlPage';

describe('NetworkScopePicker', () => {
  it('separates the network summary from its locations', async () => {
    const choose = vi.fn();
    render(
      <NetworkScopePicker
        network={{ id: 'network-1', name: 'Весёлая расчёска', locations_count: 2 }}
        currentScope={{ kind: 'network', id: 'network-1', name: 'Весёлая расчёска' }}
        locations={[
          { id: 'business-1', name: 'Весёлая расчёска · Центр', address: 'Невский, 10' },
          { id: 'business-2', name: 'Весёлая расчёска · Север', address: 'Лесная, 4' },
        ]}
        total={2}
        search=""
        setSearch={vi.fn()}
        loading={false}
        choose={choose}
        back={vi.fn()}
        loadMore={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /Сводка сети/ })).toBeInTheDocument();
    expect(screen.getByText('Невский, 10')).toBeInTheDocument();
    expect(screen.getByText('Лесная, 4')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Весёлая расчёска · Север/ }));
    expect(choose).toHaveBeenCalledWith('business', 'business-2');
  });
  it('localizes a narrowed search without reducing the total shown for the network', async () => {
    const choose = vi.fn();
    const setSearch = vi.fn();
    render(
      <LanguageContext.Provider value={{ language: 'fr', setLanguage: vi.fn(), t: en }}>
        <NetworkScopePicker
          network={{ id: 'network-1', name: 'Salon', locations_count: 7 }}
          locations={[]} total={0} search="Nord" setSearch={setSearch}
          loading={false} choose={choose} back={vi.fn()} loadMore={vi.fn()}
        />
      </LanguageContext.Provider>,
    );
    expect(screen.getByText('Établissements : 7')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Aucun établissement trouvé' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Nom ou adresse de l’établissement' })).toHaveValue('Nord');
    await userEvent.click(screen.getByRole('button', { name: /Vue d’ensemble du réseau/ }));
    expect(choose).toHaveBeenCalledWith('network', 'network-1');
  });

});
