import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeamTasks } from './TeamTasks';

const owner = { can_manage: true, can_submit: true, tasks: [], review_platforms: ['max', 'telegram'],
  members: [{ id: 'member', name: 'Анна', platforms: ['max', 'telegram'] }] };
const headers = () => ({ Authorization: 'Bearer test' });

afterEach(() => vi.unstubAllGlobals());

describe('TeamTasks', () => {
  it.each([['max_mini_app', 'max'], ['telegram_mini_app', 'telegram']])('%s assigns a task independently from the briefing', async (channel, platform) => {
    const calls: Record<string, unknown>[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url, request) => {
      if (request?.method !== 'POST') return new Response(JSON.stringify(owner));
      const fields = JSON.parse(request.body);
      calls.push(fields);
      return new Response(JSON.stringify({ id: 'task', title: fields.title, version: 1, status: 'in_progress', due_at: fields.due_at,
        expected: fields.expected, assignee_name: 'Анна', platform, review_platform: platform, reminder: true,
        assigned_to_me: false, assigned_by_me: true, feedback: '' }));
    }));
    render(<TeamTasks businessId="business" channel={channel} headers={headers} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Поставить задачу' }));
    expect(screen.getByRole('link', { name: 'Настроить подключение' })).toHaveAttribute('href', expect.stringContaining('/settings/integrations'));
    fireEvent.change(screen.getByLabelText('Что сделать'), { target: { value: 'Проверить окно' } });
    fireEvent.change(screen.getByLabelText('Ответственный'), { target: { value: 'member' } });
    fireEvent.change(screen.getByLabelText('Срок'), { target: { value: '2099-12-30T12:00' } });
    fireEvent.change(screen.getByLabelText('Что прислать на проверку'), { target: { value: 'Два фото' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Напоминать каждые 2 часа до срока' }));
    expect(calls).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Назначить задачу' }));
    await screen.findByText('Задача назначена.');
    expect(calls[0]).toMatchObject({ title: 'Проверить окно', expected: 'Два фото', assignee: 'member', platform, review_platform: platform, reminder: true });
    expect(screen.getByText('Два фото')).toBeVisible();
  });

  it('opens a completed task directly from a messenger notification', async () => {
    const link = '/max/control?screen=work_journal&item_type=team_task&item_id=selected';
    window.history.replaceState(null, '', link);
    try {
      const task = { id: 'selected', title: 'Проверить окно', version: 3, status: 'completed',
        due_at: '2099-12-30T12:00:00Z', expected: 'Фото', assignee_name: 'Анна',
        assigned_to_me: false, assigned_by_me: true, feedback: '',
        result: { text: 'Работа принята', attachments: [] } };
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ...owner, tasks: [task] }))));
      render(<TeamTasks businessId="business" channel="max_mini_app" headers={headers} compact />);
      expect(await screen.findByText('Работа принята')).toBeVisible();
      expect(screen.getByRole('button', { name: /Проверить окно.*Принято/ })).toHaveAttribute('aria-expanded', 'true');
    } finally {
      window.history.replaceState(null, '', '/');
    }
  });

  it('allows a teammate to send a photo report and shows the pending review', async () => {
    const task = { id: 'task', title: 'Проверить окно', version: 1, status: 'in_progress', due_at: '2099-12-30T12:00:00Z',
      expected: 'Фото', owner_name: 'Мария', assigned_to_me: true, assigned_by_me: false, review_platform: 'max', feedback: '' };
    const sent: FormData[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_url, request) => {
      if (request?.method !== 'POST') return new Response(JSON.stringify({ ...owner, can_manage: false, members: [], tasks: [task] }));
      sent.push(request.body);
      return new Response(JSON.stringify({ ...task, version: 2, status: 'waiting', result: { text: 'Готово', attachments: [] } }));
    }));
    render(<TeamTasks businessId="business" channel="max_mini_app" headers={headers} />);
    fireEvent.click(await screen.findByRole('button', { name: /Проверить окно/ }));
    const photo = new File(['image fixture'], 'ok.jpg', { type: 'image/jpeg' });
    fireEvent.change(screen.getByLabelText(/Фото \(до/), { target: { files: [photo] } });
    fireEvent.click(screen.getByRole('button', { name: 'Сдать и уведомить в MAX' }));
    await waitFor(() => expect(screen.getByText(/На проверке/)).toBeVisible());
    expect(sent[0].get('photos')).toEqual(photo);
    expect(screen.queryByRole('button', { name: 'Поставить задачу' })).not.toBeInTheDocument();
  });
});
