import { useLanguage, type Language } from '@/i18n/LanguageContext.logic';
import { demoProfileCopy } from './demoProfileCopy';
import { demoNavigationCopy } from '@/components/guided-tour/demoNavigationCopy';
import { demoWalkthroughCopy } from './demoWalkthroughCopy';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { DemoRoomPage, DemoRoute } from './DemoWorkspaces';
import { DemoContentPlanPage } from './DemoContentPlanPage';
import { DemoAgentsPage } from './DemoAgentsPage';
afterEach(()=>{window.localStorage.clear();window.sessionStorage.clear();});
function start(area:'today'|'operator'|'influencers'|'journal'|'finance'|'progress'|'growth',demo=true,language:Language='ru'){
 window.localStorage.setItem('language',language);
 return render(<MemoryRouter><LanguageProvider><Routes><Route element={<Outlet context={{demoMode:demo}}/>}><Route index element={<DemoRoute area={area}><p>Private page</p></DemoRoute>}/><Route path="/dashboard/content" element={<DemoContentPlanPage/>}/></Route></Routes></LanguageProvider></MemoryRouter>);
}
function DemoLocation() {
 const { search } = useLocation();
 return <output data-testid="demo-location">{search}</output>;
}
function DemoLanguageToggle() {
 const { language, setLanguage } = useLanguage();
 return <button type="button" onClick={() => setLanguage(language === 'ar' ? 'fr' : 'ar')}>Switch locale</button>;
}
describe('demo walkthrough promises',()=>{
 it.each(['today','operator'] satisfies ('today'|'operator')[])('%s opens the promised coat-care draft',async area=>{start(area);fireEvent.click(await screen.findByRole('link',{name:'Проверить материал'}));expect(await screen.findByRole('textbox',{name:'Текст'})).toHaveValue(demoWalkthroughCopy('ru').taskBody);expect(screen.getByRole('heading',{name:'Совет по уходу за шерстью после SPA-процедур'})).toBeInTheDocument();});
 it('keeps normal business screens intact',async()=>{start('today',false);expect(await screen.findByText('Private page')).toBeInTheDocument();expect(screen.queryByText('Следующий шаг')).not.toBeInTheDocument();});
 it('shows a creator offer without sending',async()=>{start('influencers');fireEvent.click(await screen.findByRole('button'));expect(screen.getByRole('button')).toHaveAttribute('aria-expanded','true');expect(screen.queryByText('demo_route_not_allowed')).not.toBeInTheDocument();});
 it('links dated observations to permanent knowledge',async()=>{start('journal');expect(await screen.findByRole('link',{name:'Знания о бизнесе'})).toHaveAttribute('href','/dashboard/profile?section=knowledge');expect(screen.getByText(/недоступен до пятницы/)).toBeInTheDocument();});
 it('shows finance without contradictory error states',async()=>{start('finance');expect(await screen.findByText('18 000 ₽')).toBeInTheDocument();expect(screen.queryByRole('alert')).not.toBeInTheDocument();expect(screen.queryByRole('link',{name:/чат/i})).not.toBeInTheDocument();});
 const profileLanguages: Language[] = ['ru', 'en', 'es', 'fr', 'de', 'kk', 'tr', 'el', 'ar', 'ha', 'hy', 'th'];
 it('translates the untouched demo draft and preserves edits when the language changes', async () => {
  const previousUrl = window.location.href;
  try {
   window.localStorage.setItem('language', 'fr');
   render(<MemoryRouter initialEntries={['/dashboard/content?item_id=demo-coat-care']}>
    <LanguageProvider><DemoContentPlanPage /><DemoLanguageToggle /></LanguageProvider>
   </MemoryRouter>);
   await screen.findByDisplayValue(demoWalkthroughCopy('fr').taskBody);
   fireEvent.click(screen.getByRole('button', { name: 'Switch locale' }));
   const draft = await screen.findByDisplayValue(demoWalkthroughCopy('ar').taskBody);
   fireEvent.change(draft, { target: { value: 'My edited draft' } });
   fireEvent.click(screen.getByRole('button', { name: 'Switch locale' }));
   expect(await screen.findByDisplayValue('My edited draft')).toBeInTheDocument();
  } finally {
   window.history.replaceState(window.history.state, '', previousUrl);
  }
 });
 it.each(profileLanguages)('starts over without dropping the selected language in %s', async language => {
  window.localStorage.setItem('language', language);
  const view = render(<MemoryRouter initialEntries={['/dashboard/content?demo_stage=preview&item_id=demo-coat-care&lang=' + language]}>
   <LanguageProvider><DemoContentPlanPage /><DemoLocation /></LanguageProvider>
  </MemoryRouter>);
  await screen.findByDisplayValue(demoWalkthroughCopy(language).taskBody);
  const header = view.container.querySelector('[data-tour-target="content-calendar"] > header');
  if (!(header instanceof HTMLElement)) throw new Error('Missing demo calendar header');
  fireEvent.click(within(header).getByRole('button'));
  await waitFor(() => expect(screen.getByTestId('demo-location')).toHaveTextContent('?lang=' + language));
  expect(view.container.querySelector('[data-tour-target="content-plan-preview"]')).toBeNull();
  fireEvent.click(within(header).getByRole('button'));
  expect(view.container.querySelector('[data-tour-target="content-plan-setup"]')).not.toBeNull();
 });
 it.each(profileLanguages)('confirms a draft save in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  window.localStorage.setItem('language', language);
  const view = render(<MemoryRouter initialEntries={['/dashboard/content?demo_stage=preview']}>
   <LanguageProvider><DemoContentPlanPage /></LanguageProvider>
  </MemoryRouter>);
  await screen.findByDisplayValue(copy.taskBody);
  const preview = view.container.querySelector('[data-tour-target="content-plan-preview"]');
  if (!(preview instanceof HTMLElement)) throw new Error('Missing draft preview');
  fireEvent.click(within(preview).getByRole('button'));
  expect(await screen.findByRole('heading', { name: copy.saveTitle })).toBeInTheDocument();
  expect(screen.getByText(copy.saveHint)).toBeInTheDocument();
 });
 it.each(profileLanguages)('selects a growth priority in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  start('growth', true, language);
  expect(await screen.findByText(copy.growthHint)).toBeInTheDocument();
  const buttons = screen.getAllByRole('button', { name: copy.focus });
  fireEvent.click(buttons[0]);
  expect(buttons[0]).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(buttons[1]);
  expect(buttons[0]).toHaveAttribute('aria-pressed', 'false');
  expect(screen.getByRole('status')).toHaveTextContent(copy.chosen);
 });
 it.each(profileLanguages)('opens and closes the localized creator proposal in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  start('influencers', true, language);
  expect(await screen.findByText(copy.creatorAudience)).toBeInTheDocument();
  const offer = screen.getByRole('button', { name: copy.offer });
  fireEvent.click(offer);
  expect(screen.getByText(copy.creatorOffer)).toBeInTheDocument();
  fireEvent.click(offer);
  expect(screen.queryByText(copy.creatorOffer)).not.toBeInTheDocument();
 });
 it.each(profileLanguages)('renders journal entries and their knowledge link in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  start('journal', true, language);
  expect(await screen.findByRole('heading', { name: copy.journalTitle })).toBeInTheDocument();
  expect(screen.getByText(copy.observation)).toBeInTheDocument();
  expect(screen.getByText(copy.decisionBody)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: demoNavigationCopy(language).knowledgeTitle }))
   .toHaveAttribute('href', '/dashboard/profile?section=knowledge');
 });
 it.each(profileLanguages)('renders the localized example chat in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  start('operator', true, language);
  expect(await screen.findByText(copy.chatUser)).toBeInTheDocument();
  expect(screen.getByText(copy.chatReply)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: copy.review }));
  expect(await screen.findByDisplayValue(copy.taskBody)).toBeInTheDocument();
 });
 it.each(profileLanguages)('renders the localized financial sample in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  start('finance', true, language);
  expect(await screen.findByText(copy.revenue)).toBeInTheDocument();
  const values = Array.from(document.querySelectorAll('dd'), element => element.textContent);
  const currency = new Intl.NumberFormat(language, { style: 'currency', currency: 'RUB', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 });
  expect(values).toEqual([currency.format(18000), (10).toLocaleString(language), currency.format(1800)]);
  fireEvent.click(screen.getByText(copy.financeEntry));
  expect(screen.getByText(copy.financeExample)).toBeInTheDocument();
 });
 it.each(profileLanguages)('renders the localized map sample in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  start('progress', true, language);
  const rating = await screen.findByText(copy.mapsFacts);
  expect(rating).toHaveTextContent((4.6).toLocaleString(language));
  expect(screen.getByText(copy.contentFacts)).toBeInTheDocument();
  expect(screen.getByText(copy.partnerFacts)).toBeInTheDocument();
  expect(screen.getByText(copy.automationFacts)).toBeInTheDocument();
  expect(screen.getByText(copy.upsellFacts)).toBeInTheDocument();
  expect(screen.getByText(copy.mapsEvidence)).toBeInTheDocument();
  expect(screen.getByText(copy.noAudit)).toBeInTheDocument();
  expect(screen.getByText(copy.mapConnected)).toBeInTheDocument();
 });
 it.each(profileLanguages)('opens the localized draft in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  start('today', true, language);
  expect(await screen.findByText(copy.next)).toBeInTheDocument();
  expect(screen.getByText(copy.partnerTask)).toBeInTheDocument();
  expect(screen.getByText(copy.snapshot)).toBeInTheDocument();
  expect(copy.snapshot).toContain(new Intl.DateTimeFormat(language, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date('2026-10-12T00:00:00Z')));
  fireEvent.click(await screen.findByRole('link', { name: copy.review }));
  expect(await screen.findByRole('heading', { name: copy.task })).toBeInTheDocument();
  expect(screen.getByDisplayValue(copy.taskBody)).toBeInTheDocument();
 });
 it.each(profileLanguages)('opens translated business knowledge from the demo profile in %s', async language => {
  window.localStorage.setItem('language', language);
  render(
   <MemoryRouter initialEntries={['/dashboard/profile']}>
    <LanguageProvider>
     <Routes><Route element={<Outlet context={{ demoMode: true }} />}>
      <Route path="/dashboard/profile" element={<DemoRoute area="profile"><p>Private page</p></DemoRoute>} />
     </Route></Routes>
    </LanguageProvider>
   </MemoryRouter>
  );
  expect(await screen.findByText(demoProfileCopy[language][1])).toBeInTheDocument();
  fireEvent.click(await screen.findByRole('link', { name: demoNavigationCopy(language).knowledgeTitle }));
  expect(await screen.findByText(demoProfileCopy[language][2])).toBeInTheDocument();
 });
 it.each(profileLanguages)('renders the read-only proposal room in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  window.localStorage.setItem('language', language);
  render(<MemoryRouter><LanguageProvider><DemoRoomPage /></LanguageProvider></MemoryRouter>);
  expect(await screen.findByRole('heading', { name: copy.roomTitle })).toBeInTheDocument();
  expect(screen.getByText(copy.roomStatus)).toBeInTheDocument();
  expect(screen.getByText(copy.roomComment)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: copy.back })).toHaveAttribute('href', '/dashboard/partnerships?demo=romashka');
 });
 it('shows a clearly read-only demo room',async()=>{window.localStorage.setItem('language','ru');const view=render(<MemoryRouter><LanguageProvider><DemoRoomPage/></LanguageProvider></MemoryRouter>);expect(await screen.findByRole('note')).toHaveTextContent(/демо/i);expect(view.container.querySelectorAll('input,textarea,form')).toHaveLength(0);});
 it.each(profileLanguages)('reviews the localized reply drafts in %s', async language => {
  const copy = demoWalkthroughCopy(language);
  window.localStorage.setItem('language', language);
  const view = render(<LanguageProvider><DemoAgentsPage /></LanguageProvider>);
  const run = await waitFor(() => {
   const button = view.container.querySelector('[data-tour-target="agents-run"] button');
   if (!button) throw new Error('Missing demo run button');
   return button;
  });
  fireEvent.click(run);
  const approvalPanel = view.container.querySelector('[data-tour-target="agents-review"]');
  if (!(approvalPanel instanceof HTMLElement)) throw new Error('Missing review panel');
  fireEvent.click(await within(approvalPanel).findByRole('button'));
  const drafts = within(approvalPanel).getAllByRole('textbox');
  expect(drafts).toHaveLength(copy.reviewTexts.length);
  drafts.forEach((field, index) => expect(field).toHaveValue(copy.reviewTexts[index]));
  fireEvent.click(within(approvalPanel).getByRole('button', { name: copy.approve }));
  expect(within(approvalPanel).getByText(copy.reviewed)).toBeInTheDocument();
 });
 it('preserves an edited reply and translates untouched replies when switching languages', async () => {
  const previousUrl = window.location.href;
  try {
   window.localStorage.setItem('language', 'fr');
   render(<LanguageProvider><DemoAgentsPage /><DemoLanguageToggle /></LanguageProvider>);
   fireEvent.click(await screen.findByRole('button', { name: 'Lancer un exemple' }));
   fireEvent.click(await screen.findByRole('button', { name: 'Vérifier et approuver' }));
   const reply = screen.getByDisplayValue(demoWalkthroughCopy('fr').reviewTexts[0]);
   fireEvent.change(reply, { target: { value: 'Ma réponse' } });
   fireEvent.click(screen.getByRole('button', { name: 'Switch locale' }));
   expect(await screen.findByDisplayValue(demoWalkthroughCopy('ar').reviewTexts[1])).toBeInTheDocument();
   expect(screen.getByDisplayValue('Ma réponse')).toBeInTheDocument();
   fireEvent.click(screen.getByRole('button', { name: demoWalkthroughCopy('ar').approve }));
   expect(screen.getByText(demoWalkthroughCopy('ar').reviewed)).toBeInTheDocument();
  } finally {
   window.history.replaceState(window.history.state, '', previousUrl);
  }
 });
 it('inspects and edits before explicit automation confirmation',async()=>{window.localStorage.setItem('language','ru');render(<LanguageProvider><DemoAgentsPage/></LanguageProvider>);fireEvent.click(await screen.findByRole('button',{name:'Запустить на примере'}));fireEvent.click(await screen.findByRole('button',{name:'Проверить черновики'}));expect(screen.getAllByRole('textbox')).toHaveLength(4);expect(screen.queryByText('Проверено владельцем · только в этой вкладке')).not.toBeInTheDocument();fireEvent.change(screen.getAllByRole('textbox')[0],{target:{value:'Исправленный ответ'}});fireEvent.click(screen.getByRole('button',{name:'Подтвердить проверку в демо'}));expect(document.querySelectorAll('time')).toHaveLength(2);expect(screen.getAllByText('Проверено владельцем · только в этой вкладке')).toHaveLength(1);});
});
