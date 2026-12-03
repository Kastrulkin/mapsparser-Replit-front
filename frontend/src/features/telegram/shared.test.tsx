import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { es } from '@/i18n/locales/es';
import { FilterSelect, ScreenBackButton, StatusPill } from './shared';

it('localizes shared defaults and keeps explicit labels and actions', () => {
  const onBack = vi.fn();
  const onFilter = vi.fn();
  render(
    <LanguageContext.Provider value={{ language: 'es', t: es, setLanguage: vi.fn() }}>
      <ScreenBackButton onClick={onBack} />
      <FilterSelect label="Estado" value="" setValue={onFilter} options={ [['active', 'Activo']] } />
      <StatusPill value="draft_generated" />
      <StatusPill value="unrecognized" />
      <StatusPill value="draft" label="En revisión" />
    </LanguageContext.Provider>,
  );

  fireEvent.click(screen.getByRole('button', { name: es.common.back }));
  expect(onBack).toHaveBeenCalledOnce();
  expect(screen.getByRole('option', { name: 'Todos' })).toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox', { name: 'Estado' }), { target: { value: 'active' } });
  expect(onFilter).toHaveBeenCalledWith('active');
  expect(screen.getByText('Borrador')).toBeInTheDocument();
  expect(screen.getByText('Estado sin indicar')).toBeInTheDocument();
  expect(screen.getByText('En revisión')).toBeInTheDocument();
});
