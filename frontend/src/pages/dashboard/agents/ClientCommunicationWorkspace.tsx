import { useLanguage } from '@/i18n/LanguageContext.logic';
import { clientCommunicationCopy } from './clientCommunicationCopy';
import { ClientDialogueGraph } from './ClientDialogueGraph';
import { ClientHandoffInbox } from './ClientHandoffInbox';
import { AIAgentSettings } from '@/components/AIAgentSettings';
import { Button } from '@/components/ui/button';
import type { DashboardOutletContext } from '@/types/business';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { ChatsPage, EmployeeChatTest } from '../ChatsPage';

export const ClientCommunicationWorkspace = () => {
  const { currentBusinessId, currentBusiness, updateBusiness } = useOutletContext<DashboardOutletContext>();
  const { language } = useLanguage();
  const [chooseBusiness, title, inbox, description, hint, navigationLabel, settings, test, conversations, handoffs, states, more] = clientCommunicationCopy[language];
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || 'settings';
  if (!currentBusinessId || !currentBusiness || currentBusiness.id !== currentBusinessId) {
    return <p role="status">{chooseBusiness}</p>;
  }
  const selectView = (value: string) => {
    const next = new URLSearchParams(params);
    next.set('view', value);
    setParams(next);
  };
  const navigation = <nav aria-label={navigationLabel} className="flex flex-wrap gap-2">
      {[
        { value: 'settings', label: settings },
        { value: 'test', label: test },
        { value: 'conversations', label: conversations },
        { value: 'handoffs', label: handoffs },
        { value: 'states', label: states },
      ].map(item => <Button key={item.value} variant={view === item.value ? 'default' : 'outline'} aria-pressed={view === item.value} onClick={() => selectView(item.value)}>{item.label}</Button>)}
    </nav>;
  return <section className="space-y-4" aria-label={title}>
    <header>
      <h1 className="text-2xl font-semibold">{view === 'handoffs' ? inbox : title}</h1>
      {view !== 'handoffs' && <><p className="text-muted-foreground">{description}</p>
      <p className="mt-2 text-sm text-muted-foreground">{hint}</p></>}
    </header>
    {view !== 'handoffs' && navigation}
    {view === 'states' ? <ClientDialogueGraph language={language} key={currentBusinessId} businessId={currentBusinessId}/> : view === 'handoffs' ? <ClientHandoffInbox language={language} key={currentBusinessId} businessId={currentBusinessId} initialConversationId={params.get('conversation_id')} /> : view === 'test' ? <EmployeeChatTest key={currentBusinessId} /> : view === 'conversations' ? <ChatsPage key={currentBusinessId} /> : <AIAgentSettings key={currentBusinessId} businessId={currentBusinessId} business={currentBusiness} onSaved={(config) => updateBusiness(currentBusinessId, { ai_agents_config: config })} />}
    {view === 'handoffs' && <details className="border-t pt-3"><summary className="cursor-pointer text-sm text-muted-foreground">{more}</summary><div className="mt-3">{navigation}</div></details>}
  </section>;
};
