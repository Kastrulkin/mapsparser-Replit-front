import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Edge } from '@xyflow/react';
import { ClientDialogueGraph } from './ClientDialogueGraph';

vi.mock('./workflow-graph', () => ({
  AgentWorkflowGraph: ({ graphEdges }: { graphEdges: Edge[] }) =>
    <ul>{graphEdges.map(edge => <li key={edge.id}>{edge.label}</li>)}</ul>,
}));
vi.mock('@/lib/auth_new', () => ({ newAuth: { getToken: () => null } }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('localizes a combined edge label and recorded stage names from a Russian API snapshot', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({
    graph: {
      nodes: [
        { id: 'greeting', label: 'Начало', x: 0, y: 0, reachable: true },
        { id: 'clarify_need', label: 'Уточнение', x: 280, y: 0, reachable: true },
      ],
      edges: [{
        id: 'greeting:clarify_need', source: 'greeting', target: 'clarify_need',
        label: 'Приветствие / Нужно уточнение',
      }],
      rules: [{ id: 'greeting', target: 'clarify_need', label: 'Приветствие' }],
    },
    current_state: 'clarify_need',
    history: [{ id: 'visit', from: 'greeting', to: 'clarify_need', at: '2026-12-01T10:00:00Z' }],
    history_note: 'Показаны последние 500 переходов. Показаны только записанные переходы.',
  })));

  render(<ClientDialogueGraph businessId="salon" conversationId="sample" language="es" />);
  expect(await screen.findByText('Saludo / Faltan detalles')).toBeVisible();
  expect(screen.getByRole('option', { name: 'Aclarar la solicitud' })).toBeVisible();
  expect(screen.getByText('Etapa actual: Aclarar la solicitud')).toBeVisible();
  expect(screen.getByText(/Inicio → Aclarar la solicitud/)).toBeVisible();
  expect(screen.getByText('Solo se muestran las transiciones de los últimos 500 eventos.')).toBeVisible();
});

it('shows the graph error in Kazakh when the request fails', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: 'Нет доступа' }, { status: 403 })));
  render(<ClientDialogueGraph businessId="salon" language="kk" />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Сызбаны жүктеу мүмкін болмады. Бетті жаңартып көріңіз.');
});
