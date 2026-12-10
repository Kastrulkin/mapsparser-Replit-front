import { ClientDialogueGraph } from './ClientDialogueGraph';
import { ClientHandoffInbox } from './ClientHandoffInbox';
import { AIAgentSettings } from '@/components/AIAgentSettings';
import { Button } from '@/components/ui/button';
import type { DashboardOutletContext } from '@/types/business';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { ChatsPage, EmployeeChatTest } from '../ChatsPage';

export const ClientCommunicationWorkspace = () => {
  const { currentBusinessId, currentBusiness, updateBusiness } = useOutletContext<DashboardOutletContext>();
  const [params, setParams] = useSearchParams();
  const view = params.get('view') || 'settings';
  if (!currentBusinessId || !currentBusiness || currentBusiness.id !== currentBusinessId) {
    return <p role="status">Выберите бизнес для настройки общения с клиентами.</p>;
  }
  const selectView = (value: string) => {
    const next = new URLSearchParams(params);
    next.set('view', value);
    setParams(next);
  };
  const navigation = <nav aria-label="Управление общением" className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1.5">
      {[
        { value: 'settings', label: 'Поведение и включение' },
        { value: 'test', label: 'Проверка ответов' },
        { value: 'conversations', label: 'Диалоги' },
        { value: 'handoffs', label: 'Сотруднику' },
        { value: 'states', label: 'Состояния' },
      ].map(item => <Button key={item.value} variant={view === item.value ? 'default' : 'ghost'} className="min-h-11 flex-1 rounded-lg px-4" aria-pressed={view === item.value} onClick={() => selectView(item.value)}>{item.label}</Button>)}
    </nav>;
  return <section className="space-y-4" aria-label="Общение с клиентами">
    <header>
      <h2 className="text-lg font-medium">{view === 'handoffs' ? 'Сообщения клиентов' : 'Общение с клиентами'}</h2>
    </header>
    {view !== 'handoffs' && navigation}
    {view === 'states' ? <ClientDialogueGraph key={currentBusinessId} businessId={currentBusinessId}/> : view === 'handoffs' ? <ClientHandoffInbox key={currentBusinessId} businessId={currentBusinessId} initialConversationId={params.get('conversation_id')} /> : view === 'test' ? <EmployeeChatTest key={currentBusinessId} /> : view === 'conversations' ? <ChatsPage key={currentBusinessId} embedded /> : <AIAgentSettings key={currentBusinessId} businessId={currentBusinessId} business={currentBusiness} onSaved={(config) => updateBusiness(currentBusinessId, { ai_agents_config: config })} />}
    {view === 'handoffs' && <details className="border-t pt-3"><summary className="cursor-pointer text-sm text-muted-foreground">Другие разделы общения</summary><div className="mt-3">{navigation}</div></details>}
  </section>;
};
