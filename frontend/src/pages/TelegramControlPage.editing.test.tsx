import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { ru } from '@/i18n/locales/ru';
import { TelegramControlPage } from './TelegramControlPage';

const respond = (data: unknown) => Promise.resolve(new Response(JSON.stringify(data), { status: 200, headers: { 'Content-Type': 'application/json' } }));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.localStorage.clear(); window.sessionStorage.clear(); });

for (const platform of ['telegram','max']) it(platform + ': preserves the content editor when menu, back or business switch is requested', async () => {
  window.history.replaceState({},'', '/' + platform + '/control');
  window.localStorage.setItem('localos-mini-onboarding-v3:qa-owner','completed');
  window.sessionStorage.clear();
  Object.defineProperty(window,'Telegram',{ configurable:true,value:{WebApp:{initData:'qa-init',ready:vi.fn(),expand:vi.fn()}} });
  Object.defineProperty(window,'WebApp',{ configurable:true,value:{initData:'qa-init'} });
  vi.stubGlobal('fetch',vi.fn((input:RequestInfo|URL) => {
    const url=String(input);
    if(url.endsWith('/bootstrap'))return respond({success:true,user:{id:'qa-owner',name:'QA'},web_session_token:'qa-session',today_v2_enabled:false,selected_scope:{kind:'business',id:'business-qa',name:'Тестовый бизнес',business_ids:['business-qa'],can_switch:true},summary:{attention_items:[]},catalog:{businesses:[{id:'business-qa',name:'Тестовый бизнес'},{id:'business-other',name:'Другой бизнес'}],networks:[],total_choices:2},navigation:[{key:'today',label:'Сегодня',group:'primary',status:'available'},{key:'content',label:'Контент',group:'tools',status:'available'},{key:'operator',label:'Чат с LocalOS',group:'primary',status:'available'}]});
    if(url.includes('/mobile/modules/content?'))return respond({status:'available',items:[{id:'content-qa',title:'Синтетический пост',draft_text:'Исходный текст',scheduled_for:'2026-10-25',business_id:'business-qa'}]});
    if(url.includes('/mobile/workspace'))return respond({items:[],summary:{attention_items:[]}});
    return respond({items:[],jobs:[]});
  }));
  const user=userEvent.setup();
  render(<LanguageContext.Provider value={{language:'ru',setLanguage:vi.fn(),t:ru}}><TelegramControlPage/></LanguageContext.Provider>);
  await user.click(await screen.findByRole('button',{name:'Меню'}));
  await user.click(await screen.findByRole('button',{name:'Контент'}));
  await user.click(await screen.findByRole('button',{name:'Изменить план'}));
  await user.click(await screen.findByRole('button',{name:'Редактировать текст'}));
  await user.click(screen.getByRole('textbox',{name:'Текст публикации'}));
  await user.paste(' — несохранённая правка');
  await user.click(screen.getByRole('button',{name:'Меню'}));
  expect(screen.getByRole('textbox',{name:'Текст публикации'})).toHaveValue('Исходный текст — несохранённая правка');
  expect(screen.getByRole('alert')).toHaveTextContent('Сначала сохраните или отмените редактирование публикации');
  await user.click(screen.getByRole('button',{name:'Назад'}));
  expect(screen.getByRole('textbox',{name:'Текст публикации'})).toBeVisible();
  await user.click(screen.getByRole('button',{name:/Тестовый бизнес/}));
  expect(screen.queryByRole('heading',{name:'Где работаем?'})).not.toBeInTheDocument();
  expect(screen.getByRole('textbox',{name:'Текст публикации'})).toBeVisible();
  await user.click(screen.getByRole('button',{name:'Отменить правки'}));
  await user.click(screen.getByRole('button',{name:'Меню'}));
  await waitFor(() => expect(screen.getByRole('heading',{name:'Меню'})).toBeVisible());
});

it('opens and edits a service in French without translating stored values', async () => {
  window.history.replaceState({}, '', '/telegram/control');
  window.localStorage.setItem('localos-mini-onboarding-v3:qa-owner', 'completed');
  Object.defineProperty(window, 'Telegram', { configurable: true, value: { WebApp: { initData: 'qa-init', ready: vi.fn(), expand: vi.fn() } } });
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url.endsWith('/bootstrap')) return respond({
      success: true, user: { id: 'qa-owner', name: 'QA' }, web_session_token: 'qa-session', today_v2_enabled: false,
      selected_scope: { kind: 'business', id: 'business-qa', name: 'Salon', business_ids: ['business-qa'] },
      summary: { attention_items: [] }, catalog: { businesses: [{ id: 'business-qa', name: 'Salon' }], networks: [], total_choices: 1 },
      resolved_deep_link: { screen: 'services' },
      navigation: [{ key: 'today', label: 'Aujourd’hui', group: 'primary', status: 'available' }, { key: 'services', label: 'Services', group: 'tools', status: 'available' }],
    });
    if (url.endsWith('/mobile/services/service-qa')) {
      return Promise.resolve(new Response(JSON.stringify({ error: 'Ошибка сервера' }), { status: 500 }));
    }
    if (url.includes('/mobile/modules/services?')) return respond({ status: 'available', items: [{ id: 'service-qa', title: 'Маникюр', status: 'active' }] });
    if (url.endsWith('/actions/preview')) return respond({
      preview: { action_id: 'services-preview', analysis: { before_count: 7, after_count: 5 }, objects: [] },
    });
    return respond({ items: [], jobs: [], summary: { attention_items: [] } });
  }));
  const user = userEvent.setup();
  render(<LanguageContext.Provider value={{ language: 'fr', setLanguage: vi.fn(), t: ru }}><TelegramControlPage /></LanguageContext.Provider>);
  await waitFor(() => expect(screen.getByText('Prix non renseigné')).toBeVisible());
  expect(screen.getByText('Active')).toBeVisible();
  await user.click(screen.getByRole('button', { name: /Simplifier la liste/ }));
  expect(await screen.findByText(/contient 7 entrées.*en restera environ 5/)).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Annuler' }));

  await user.click(screen.getByRole('button', { name: 'Modifier' }));
  expect(screen.getByRole('textbox', { name: 'Nom de la prestation' })).toHaveValue('Маникюр');
  expect(screen.getByRole('button', { name: 'Enregistrer les modifications' })).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }));
  expect(await screen.findByText('Impossible d’enregistrer la prestation.')).toBeVisible();
  expect(screen.queryByText('Ошибка сервера')).not.toBeInTheDocument();

});
