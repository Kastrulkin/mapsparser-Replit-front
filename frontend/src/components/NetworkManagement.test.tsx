import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { es } from '@/i18n/locales/es';
import { NetworkManagement } from './NetworkManagement';

const { toast } = vi.hoisted(() => ({ toast: vi.fn() }));
vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast }) }));
vi.mock('react-router-dom', () => ({ useOutletContext: () => ({}) }));
vi.mock('@/lib/browserSessionFetch', () => ({
    browserBearerToken: () => 'example',
    browserAuthenticationAvailable: () => true,
}));

const copy = es.dashboard.network;
const failedResponse = () => Response.json({ error: 'Ошибка сервера' }, { status: 500 });

afterEach(() => {
    cleanup();
    toast.mockClear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

function openNetwork() {
    render(
        <LanguageContext.Provider value={{ language: 'es', setLanguage: vi.fn(), t: es }}>
            <NetworkManagement />
        </LanguageContext.Provider>,
    );
    fireEvent.click(screen.getByRole('button', { name: copy.network }));
}

it('shows a localized list error and reloads the networks on retry', async () => {
    vi.stubGlobal('fetch', vi.fn()
        .mockResolvedValueOnce(failedResponse())
        .mockResolvedValueOnce(Response.json({ success: true, networks: [{ id: 'one', name: 'Sur' }] })));
    openNetwork();
    expect(await screen.findByText('No se han podido cargar tus redes.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: copy.tryAgain }));
    expect(await screen.findByRole('option', { name: 'Sur' })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
});

it('shows the operation error in Spanish when creating a network fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn()
        .mockResolvedValueOnce(Response.json({ success: true, networks: [] }))
        .mockResolvedValueOnce(failedResponse()));
    openNetwork();
    fireEvent.change(screen.getByLabelText(copy.create.name), { target: { value: 'Sur' } });
    fireEvent.click(screen.getByRole('button', { name: copy.create.submit }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ description: copy.create.error }),
    ));
});

it('asks the user to sign in again when saving a location after the session expires', async () => {
    vi.stubGlobal('fetch', vi.fn()
        .mockResolvedValueOnce(Response.json({ success: true, networks: [{ id: 'one', name: 'Sur' }] }))
        .mockResolvedValueOnce(Response.json({ error: 'Требуется авторизация' }, { status: 401 })));
    openNetwork();
    fireEvent.change(await screen.findByLabelText(copy.points.name), { target: { value: 'Centro' } });
    fireEvent.click(screen.getByRole('button', { name: copy.points.save }));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Inicia sesión e inténtalo de nuevo.' }),
    ));
});
