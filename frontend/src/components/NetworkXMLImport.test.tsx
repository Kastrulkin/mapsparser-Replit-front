import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { networkXmlCopy } from '@/i18n/networkXmlCopy';
import { NetworkXMLImport } from './NetworkXMLImport';

afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
});

function show(language: keyof typeof networkXmlCopy) {
    return render(
        <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
            <NetworkXMLImport networkId="example" onImportComplete={vi.fn()} />
        </LanguageContext.Provider>,
    );
}

function selectFile(container: HTMLElement, name: string) {
    const input = container.querySelector('input[type=file]');
    if (!input) throw new Error('Missing file input');
    fireEvent.change(input, { target: { files: [new File(['<companies/>'], name)] } });
}

const languages: (keyof typeof networkXmlCopy)[] = ['ru', 'en', 'fr', 'es', 'el', 'de', 'th', 'ar', 'ha', 'tr', 'hy', 'kk'];

it.each(languages)('shows localized selection and validation in %s', language => {
    const copy = networkXmlCopy[language];
    const { container } = show(language);
    expect(screen.getByText(copy[0])).toBeTruthy();
    expect(screen.getByText(copy[1])).toBeTruthy();
    selectFile(container, 'locations.csv');
    expect(screen.getByRole('alert')).toHaveTextContent(copy[10]);
    selectFile(container, 'locations.xml');
    expect(screen.getByRole('button', { name: copy[3] })).toBeTruthy();
});

it('localizes a rejected file and allows retrying in Spanish', async () => {
    const fetch = vi.fn()
        .mockResolvedValueOnce(new Response(JSON.stringify({ error: 'Ошибка XML' }), { status: 400 }))
        .mockResolvedValueOnce(new Response(JSON.stringify({
            success: true,
            created_count: 2,
            summary: { with_coordinates: 2, with_phone: 1, with_email: 0, duplicates_skipped: 1 },
        })));
    vi.stubGlobal('fetch', fetch);
    const { container } = show('es');
    selectFile(container, 'locations.xml');
    fireEvent.click(screen.getByRole('button', { name: 'Importar establecimientos' }));
    expect(await screen.findByText(/No se ha podido leer el archivo/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Importar establecimientos' }));
    expect(await screen.findByText('Establecimientos añadidos: 2')).toBeTruthy();
    expect(screen.getByText('• Duplicados omitidos: 1')).toBeTruthy();
});
