import { act,render,screen,waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach,expect,it,vi } from 'vitest';
import { PreparedPartnershipMessages } from './PreparedPartnershipMessages';
const request=vi.hoisted(()=>vi.fn());
vi.mock('@/lib/auth_new',()=>({newAuth:{makeRequest:request}}));
const entry={id:'campaign',lead_id:'lead',name:'Компания',status:'draft',needs_review:true,review_digest:'digest',policy_json:{prepared_group:'Новые партнёры'},touches:[{id:'touch',channel:'telegram',generated_text:'Здравствуйте! Готовый текст владельца.',recipient:'@recipient',sender_name:'Подключённый отправитель',status:'draft'}]};
beforeEach(()=>{request.mockReset();});
it('shows exact copy and recipient without implying delivery',async()=>{request.mockResolvedValue({items:[entry]});render(<MemoryRouter><PreparedPartnershipMessages businessId="one"/></MemoryRouter>);expect(await screen.findByText('Здравствуйте! Готовый текст владельца.')).toBeVisible();expect(screen.getByText('Telegram · @recipient')).toBeVisible();expect(screen.getByText('Готово к вашему просмотру')).toBeVisible();expect(request).toHaveBeenCalledTimes(1);});
it('requires explicit text review and never calls approval or send endpoints',async()=>{request.mockResolvedValue({items:[entry]});render(<MemoryRouter><PreparedPartnershipMessages businessId="one"/></MemoryRouter>);const u=userEvent.setup();await u.click(await screen.findByRole('button',{name:'Посмотреть все касания (1)'}));expect(screen.getByRole('dialog',{name:'Проверьте сообщения для Компания'})).toBeVisible();const button=screen.getByRole('button',{name:'Подтвердить только тексты'});expect(button).toBeDisabled();await u.click(screen.getByRole('checkbox'));await u.click(button);await waitFor(()=>expect(request).toHaveBeenCalledWith('/partnership/prepared-messages',expect.objectContaining({method:'POST'})));expect(request.mock.calls.every(([url])=>!url.includes('/approve')&&!url.includes('/send'))).toBe(true);});
it('clears data and ignores late responses on business change',async()=>{let late:(v:unknown)=>void=()=>{};request.mockImplementationOnce(()=>new Promise(resolve=>{late=resolve;})).mockResolvedValue({items:[]});const view=render(<MemoryRouter><PreparedPartnershipMessages businessId="one"/></MemoryRouter>);view.rerender(<MemoryRouter><PreparedPartnershipMessages businessId="two"/></MemoryRouter>);late({items:[entry]});await waitFor(()=>expect(screen.getByText(/Готовых обращений пока нет/)).toBeVisible());expect(screen.queryByText('Здравствуйте! Готовый текст владельца.')).toBeNull();});
it('waits for durable preparation instead of treating queue admission as saved copy',async()=>{request.mockImplementation((url,options)=>Promise.resolve(options?.method==='POST'?{job:{id:'job',terminal:true,status:'failed',error:'История недоступна'}}:{items:[entry]}));render(<MemoryRouter><PreparedPartnershipMessages businessId="one"/></MemoryRouter>);const u=userEvent.setup();await screen.findByText('Здравствуйте! Готовый текст владельца.');await u.click(screen.getByText('Добавить уже подготовленные тексты'));await u.upload(screen.getByLabelText('Файл подготовленных касаний'),new File([JSON.stringify([{lead_id:'lead',touches:[{text:'Готовое письмо'}]}])],'prepared.json',{type:'application/json'}));await u.click(screen.getByRole('button',{name:'Сохранить касания без отправки'}));expect(await screen.findByRole('alert')).toHaveTextContent('История недоступна');expect(screen.getByText('Здравствуйте! Готовый текст владельца.')).toBeVisible();expect(screen.queryByText(/Сохранено компаний: 1/)).toBeNull();expect(request.mock.calls.every(([url])=>!url.includes('/approve')&&!url.includes('/send'))).toBe(true);});

it('does not change parent counts after the business screen has unmounted',async()=>{let resolveLate:(value:unknown)=>void=()=>{};request.mockImplementation(()=>new Promise(resolve=>{resolveLate=resolve;}));const count=vi.fn();const view=render(<MemoryRouter><PreparedPartnershipMessages businessId="one" onCountChange={count}/></MemoryRouter>);view.unmount();resolveLate({items:[entry]});await Promise.resolve();await Promise.resolve();expect(count).not.toHaveBeenCalled();});

it('opens the selected partner and saved campaign for scheduling',async()=>{request.mockResolvedValue({items:[{...entry,needs_review:false}]});render(<MemoryRouter><PreparedPartnershipMessages businessId="one"/></MemoryRouter>);const link=await screen.findByRole('link',{name:'Перейти к отправке'});expect(link.getAttribute('href')).toBe('/dashboard/partnerships?business_id=one&section=letters&campaign_id=campaign&lead=lead&item_id=lead');});

it('loads letters only for the selected saved group',async()=>{request.mockResolvedValue({items:[entry]});render(<MemoryRouter><PreparedPartnershipMessages businessId="one" searchTaskId="group one"/></MemoryRouter>);await screen.findByText('Здравствуйте! Готовый текст владельца.');expect(request).toHaveBeenCalledWith('/partnership/prepared-messages?business_id=one&search_task_id=group%20one');expect(screen.getByText(/Выбранная подборка/)).toBeVisible();});
it('ignores late letters from the previous group in the same business',async()=>{let late:(v:unknown)=>void=()=>{};request.mockImplementationOnce(()=>new Promise(resolve=>{late=resolve;})).mockResolvedValue({items:[]});const view=render(<MemoryRouter><PreparedPartnershipMessages businessId="one" searchTaskId="old"/></MemoryRouter>);view.rerender(<MemoryRouter><PreparedPartnershipMessages businessId="one" searchTaskId="new"/></MemoryRouter>);await screen.findByText(/Готовых обращений пока нет/);late({items:[entry]});await Promise.resolve();expect(screen.queryByText('Здравствуйте! Готовый текст владельца.')).toBeNull();expect(request).toHaveBeenCalledWith('/partnership/prepared-messages?business_id=one&search_task_id=new');});


it('does not overlap background refresh requests',async()=>{vi.useFakeTimers();let next:(v:unknown)=>void=()=>{};request.mockResolvedValueOnce({items:[entry],jobs:[{id:'pending'}]}).mockImplementation(()=>new Promise(resolve=>{next=resolve;}));let view:ReturnType<typeof render>|undefined;try{await act(async()=>{view=render(<MemoryRouter><PreparedPartnershipMessages businessId="one"/></MemoryRouter>);await Promise.resolve();});await act(async()=>{await vi.advanceTimersByTimeAsync(5000);});expect(request).toHaveBeenCalledTimes(2);await act(async()=>{await vi.advanceTimersByTimeAsync(15000);});expect(request).toHaveBeenCalledTimes(2);await act(async()=>{next({items:[entry],jobs:[]});await Promise.resolve();});}finally{view?.unmount();vi.useRealTimers();}});


it('keeps the company list clear while loading the letters count',async()=>{request.mockResolvedValue({items:[entry]});const count=vi.fn();const view=render(<MemoryRouter><PreparedPartnershipMessages businessId="one" showMessages={false} onCountChange={count}/></MemoryRouter>);await waitFor(()=>expect(count).toHaveBeenCalledWith(1));expect(screen.queryByText('Здравствуйте! Готовый текст владельца.')).toBeNull();view.rerender(<MemoryRouter><PreparedPartnershipMessages businessId="one" showMessages onCountChange={count}/></MemoryRouter>);expect(await screen.findByText('Здравствуйте! Готовый текст владельца.')).toBeVisible();expect(request).toHaveBeenCalledTimes(1);});

it('closes the review dialog when returning to the company list',async()=>{request.mockResolvedValue({items:[entry]});const view=render(<MemoryRouter><PreparedPartnershipMessages businessId="one" showMessages/></MemoryRouter>);await userEvent.click(await screen.findByRole('button',{name:'Посмотреть все касания (1)'}));expect(screen.getByRole('dialog')).toBeVisible();view.rerender(<MemoryRouter><PreparedPartnershipMessages businessId="one" showMessages={false}/></MemoryRouter>);expect(screen.queryByRole('dialog')).toBeNull();view.rerender(<MemoryRouter><PreparedPartnershipMessages businessId="one" showMessages/></MemoryRouter>);expect(screen.queryByRole('dialog')).toBeNull();});

it('reads miniapp messages using its own session instead of web authentication',async()=>{
 sessionStorage.setItem('localos_mini_session','test-mini-session');
 const fetchMock=vi.fn().mockResolvedValue({ok:true,json:async()=>({items:[entry]})});vi.stubGlobal('fetch',fetchMock);
 try {render(<MemoryRouter><PreparedPartnershipMessages businessId="one" searchTaskId="chosen" mobile/></MemoryRouter>);
 expect(await screen.findByText('Здравствуйте! Готовый текст владельца.')).toBeVisible();
 expect(fetchMock).toHaveBeenCalledWith('/api/partnership/prepared-messages?business_id=one&search_task_id=chosen',{headers:{Authorization:'Bearer test-mini-session','Content-Type':'application/json'}});
 expect(request).not.toHaveBeenCalled();
 }finally{vi.unstubAllGlobals();sessionStorage.clear();}
});
it('does not claim there are no letters when loading failed',async()=>{request.mockRejectedValue(new Error('Сессия истекла'));render(<MemoryRouter><PreparedPartnershipMessages businessId="one"/></MemoryRouter>);expect(await screen.findByRole('alert')).toHaveTextContent('Сессия истекла');expect(screen.queryByText(/Готовых обращений пока нет/)).toBeNull();});

it('keeps the mobile list compact and opens the saved copy for review', async () => {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ items: [entry] }), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  try {
    render(<MemoryRouter><PreparedPartnershipMessages businessId="one" mobile /></MemoryRouter>);
    const user = userEvent.setup();
    const disclosure = screen.getByText('Письма партнёрам').closest('details');
    expect(disclosure).not.toHaveAttribute('open');
    await user.click(screen.getByText('Письма партнёрам'));
    expect(disclosure).toHaveAttribute('open');
    await user.click(await screen.findByRole('button', { name: 'Открыть письма (1)' }));
    expect(await screen.findByText('Здравствуйте! Готовый текст владельца.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Подтвердить только тексты' })).toBeDisabled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllGlobals();
  }
});
