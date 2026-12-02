import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CreatorOfferBuilder } from './CreatorOfferBuilder';


const { makeRequest } = vi.hoisted(() => ({ makeRequest: vi.fn() }));
vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest } }));

describe('CreatorOfferBuilder', () => {
  it('explains mass distribution and requires a recipient preview before submission', () => {
    render(<CreatorOfferBuilder businessId="business-1" businessCity="Санкт-Петербург" onSubmitted={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Что получит автор и за что?' })).toBeInTheDocument();
    expect(screen.getByText(/Авторы из подборки получат приоритет/)).toBeInTheDocument();
    expect(screen.getByLabelText('Город')).toHaveValue('Санкт-Петербург');
    expect(screen.getByRole('button', { name: 'Услугу' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'За результат' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('Способ учёта')).toHaveValue('promo_code');
    expect(screen.getByLabelText('Целевое количество')).toHaveValue(3);
    expect(screen.getByRole('button', { name: 'Передать LocalOS' })).toBeDisabled();
  });

  it('supports money for a fixed number of publications', async () => {
    render(<CreatorOfferBuilder businessId="business-1" businessCity="Санкт-Петербург" onSubmitted={vi.fn()} />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Деньги' }));
    await user.click(screen.getByRole('button', { name: 'За публикации' }));

    expect(screen.getByLabelText('Сумма')).toBeInTheDocument();
    expect(screen.getByLabelText('Валюта')).toHaveValue('RUB');
    expect(screen.getByLabelText('Сколько публикаций нужно')).toHaveValue(1);
    expect(screen.queryByLabelText('Способ учёта')).not.toBeInTheDocument();
    expect(screen.getByText(/Учитываются проверенные публикации/)).toBeInTheDocument();
  });

  it('saves Armenian defaults and renders the recipient preview before enabling review', async () => {
    makeRequest.mockReset();
    makeRequest.mockResolvedValueOnce({ campaign: { id: 'draft-1' } });
    makeRequest.mockResolvedValueOnce({ preview: {
      eligible: 3, active_accounts: 2, pending_accounts: 1, shortlisted: 1,
      excluded: 1, excluded_reasons: { geography_mismatch: 1 },
    } });
    const user = userEvent.setup();
    render(<CreatorOfferBuilder language="hy" businessId="business-1" businessCity="Երևան" onSubmitted={vi.fn()} />);

    const submit = screen.getByRole('button', { name: 'Ուղարկել ստուգման' });
    expect(submit).toBeDisabled();
    await user.type(screen.getByLabelText('Գովազդվող ծառայությունը'), 'Սանրվածք');
    await user.click(screen.getByRole('button', { name: 'Դիտել ստացողներին' }));

    expect(await screen.findByRole('heading', { name: 'Ո՞վ կստանա առաջարկը ստուգումից հետո' })).toBeVisible();
    expect(screen.getByText(/Տեղադրությունը չի համապատասխանում/)).toBeVisible();
    const [url, options] = makeRequest.mock.calls[0];
    expect(url).toBe('/promotion/influencers/campaigns');
    expect(JSON.parse(options.body)).toMatchObject({
      title: 'Առաջարկ՝ Սանրվածք',
      goal: 'Ստանալ պատասխաններ տեղացի հեղինակներից',
      geography: { city: 'Երևան' },
    });
    expect(submit).toBeEnabled();
  });

  it('updates a visible error when the language changes and keeps the entered service', async () => {
    makeRequest.mockReset();
    makeRequest.mockRejectedValueOnce(new Error('Network failure'));
    const user = userEvent.setup();
    const props = { businessId: 'business-1', businessCity: 'Երևան', onSubmitted: vi.fn() };
    const { rerender } = render(<CreatorOfferBuilder {...props} language="en" />);

    await user.type(screen.getByLabelText('Service to promote'), 'Haircut');
    await user.click(screen.getByRole('button', { name: 'Preview recipients' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not preview recipients.');

    rerender(<CreatorOfferBuilder {...props} language="hy" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Չհաջողվեց որոշել ստացողներին։');
    expect(screen.getByLabelText('Գովազդվող ծառայությունը')).toHaveValue('Haircut');
    expect(screen.getByRole('button', { name: 'Ուղարկել ստուգման' })).toBeDisabled();
  });
});
