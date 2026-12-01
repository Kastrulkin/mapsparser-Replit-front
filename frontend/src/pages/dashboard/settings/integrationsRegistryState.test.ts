import { expect, it } from 'vitest';
import { mapIntegrationsState } from './integrationsRegistryState';

it('localizes next steps while preserving connection states and account identifiers', () => {
  const services = mapIntegrationsState({
    yougileStatus: { connected: true, configured: false },
    externalAccounts: [{ source: 'google_sheets', external_id: 'owner+$&@example.com' }],
  }, 'es');

  expect(services.find(service => service.id === 'yougile')?.nextAction)
    .toBe('Elige un tablero y una columna.');
  expect(services.find(service => service.id === 'google_sheets')?.nextAction)
    .toBe('Cuenta conectada: owner+$&@example.com.');
  expect(services.find(service => service.id === 'altegio')?.nextAction)
    .toBe('Usa los tokens de la sucursal para conectar Altegio.');
});
