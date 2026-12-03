import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { BusinessChangeForm, type BusinessManagementSchema } from './BusinessChangeForm';
import { newAuth } from '@/lib/auth_new';
vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const schema: BusinessManagementSchema = {fields:[],roles:[{key:'master',label:'Мастер',permissions:['свои рабочие сведения']}],
  businesses:[{id:'b',name:'Салон',network_id:null}],can_manage_team:true,can_edit:true,profile:{values:{}}};

it('keeps the single business selected without showing search controls', () => {
  render(<BusinessChangeForm businessId="b" kind="team" schema={schema} isRu onSaved={vi.fn()} />);
  expect(screen.getByRole('checkbox', {name:'Салон'})).toBeChecked();
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name:'Выбранные (1)'})).not.toBeInTheDocument();
});

it('requires review before granting access and preserves a failed invitation result', async () => {
  const request=vi.mocked(newAuth.makeRequest);
  request.mockResolvedValueOnce({operator_result:{status:'approval_required',chat_response:'Анна · Мастер · Салон',approval:{action_id:'a'}}});
  request.mockResolvedValueOnce({operator_result:{status:'completed',chat_response:'Доступ сохранён. Приглашение отправить не удалось.'}});
  const saved=vi.fn();const user=userEvent.setup();
  render(<BusinessChangeForm businessId="b" kind="team" schema={schema} isRu onSaved={saved} />);
  await user.type(screen.getByLabelText('Имя сотрудника'),'Анна');
  await user.type(screen.getByLabelText('Email'),'anna@example.ru');
  await user.selectOptions(screen.getByLabelText('Роль'),'master');
  await user.click(screen.getByLabelText('Отправить приглашение по email после подтверждения'));
  await user.click(screen.getByRole('button',{name:'Проверить изменения'}));
  expect(await screen.findByRole('status')).toHaveTextContent('Анна · Мастер · Салон');
  expect(saved).not.toHaveBeenCalled();expect(request).toHaveBeenCalledTimes(1);
  const data=JSON.parse(String(request.mock.calls[0][1]?.body));
  expect(data.arguments).toMatchObject({email:'anna@example.ru',role:'master',scope:'business',businesses:['b'],send_invitation:true});
  await user.click(screen.getByRole('button',{name:'Подтвердить'}));
  expect(saved).toHaveBeenCalledWith('Доступ сохранён. Приглашение отправить не удалось.');
});

it('invalidates the visible confirmation when the recipient changes', async () => {
  vi.mocked(newAuth.makeRequest).mockResolvedValueOnce({operator_result:{status:'approval_required',chat_response:'Preview',approval:{action_id:'a'}}});
  const user=userEvent.setup();render(<BusinessChangeForm businessId="b" kind="team" schema={schema} isRu onSaved={vi.fn()} />);
  await user.type(screen.getByLabelText('Email'),'anna@example.ru');await user.selectOptions(screen.getByLabelText('Роль'),'master');
  await user.click(screen.getByRole('button',{name:'Проверить изменения'}));
  expect(await screen.findByRole('button',{name:'Подтвердить'})).toBeInTheDocument();
  await user.type(screen.getByLabelText('Email'),'x');
  expect(screen.queryByRole('button',{name:'Подтвердить'})).not.toBeInTheDocument();
});

it('finds a business outside the initial list and keeps both selections for review', async () => {
  const request = vi.mocked(newAuth.makeRequest);
  request.mockResolvedValueOnce({businesses:[{id:'platform',name:'ЛокалОС'}],has_more:false});
  request.mockResolvedValueOnce({operator_result:{status:'approval_required',chat_response:'Салон и ЛокалОС',approval:{action_id:'review'}}});
  const user = userEvent.setup();
  render(<BusinessChangeForm businessId="b" kind="team" schema={{...schema,businesses_has_more:true}} isRu onSaved={vi.fn()} />);
  const search = screen.getByRole('searchbox',{name:'Поиск по названию бизнеса'});
  await user.type(screen.getByLabelText('Email'),'staff@example.ru');
  await user.selectOptions(screen.getByLabelText('Роль'),'master');
  await user.type(search,'ЛокалОС');
  const match = await screen.findByRole('checkbox',{name:'ЛокалОС'});
  const query = new URL(request.mock.calls[0][0], 'https://localos.test').searchParams;
  expect(query.get('business_id')).toBe('b');
  expect(query.get('team_business_query')).toBe('ЛокалОС');
  await user.type(search,'{Enter}');
  expect(request).toHaveBeenCalledTimes(1);
  await user.click(match);
  await user.click(screen.getByRole('button',{name:'Выбранные (2)'}));
  expect(screen.getByRole('checkbox',{name:'Салон'})).toBeChecked();
  expect(screen.getByRole('checkbox',{name:'ЛокалОС'})).toBeChecked();
  await user.click(screen.getByRole('button',{name:'Проверить изменения'}));
  expect(await screen.findByRole('button',{name:'Подтвердить'})).toBeVisible();
  expect(JSON.parse(String(request.mock.calls[1][1]?.body)).arguments).toMatchObject({
    businesses:['b','platform'],scope:'business',send_invitation:false,
  });
  expect(request).toHaveBeenCalledTimes(2);
});

it('discards a late response and allows retrying the current query', async () => {
  const request = vi.mocked(newAuth.makeRequest);
  let resolveOld = (_value: unknown) => {};
  request.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve; }));
  request.mockRejectedValueOnce(new Error('offline'));
  request.mockResolvedValueOnce({businesses:[],has_more:false});
  const user = userEvent.setup();
  render(<BusinessChangeForm businessId="b" kind="team" schema={{...schema,businesses_has_more:true}} isRu onSaved={vi.fn()} />);
  const search = screen.getByRole('searchbox');
  await user.type(search,'Riderra');
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  await user.clear(search);
  await user.type(search,'ЛокалОС');
  await screen.findByRole('button',{name:'Повторить поиск'});
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
  await act(async () => resolveOld({businesses:[{id:'r',name:'Riderra'}],has_more:false}));
  expect(screen.queryByRole('checkbox',{name:'Riderra'})).not.toBeInTheDocument();
  await user.click(screen.getByRole('button',{name:'Повторить поиск'}));
  expect(await screen.findByText('Бизнесы не найдены.')).toBeVisible();
  await user.click(screen.getByRole('button',{name:'Выбранные (1)'}));
  expect(screen.getByRole('checkbox',{name:'Салон'})).toBeChecked();
});
