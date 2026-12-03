import { useEffect, useRef, useState } from 'react';
import { DashboardSection } from './DashboardPrimitives';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { browserBearerToken } from '@/lib/browserSessionFetch';
import { newAuth } from '@/lib/auth_new';
import { BusinessChangeForm, type BusinessManagementSchema } from './BusinessChangeForm';

type Member = {
  id: string; name: string; email: string; is_active: boolean;
  access: { role: string; scope: string }[];
};
type Directory = { businessId: string; members: Member[]; error: boolean };

export function BusinessMembers({ businessId, businessName, isRu }: { businessId: string | null; businessName?: string; isRu: boolean }) {
  const [directory, setDirectory] = useState<Directory | null>(null);
  const [reload, setReload] = useState(0);
  const [schema, setSchema] = useState<{ businessId: string; data: BusinessManagementSchema } | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [schemaError, setSchemaError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{businessId:string;message:string} | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    setAdding(false); setEditing(null); setSchema(null); setSchemaError(null);
    if (!businessId) return;
    let active = true;
    newAuth.makeRequest(`/operator/business-management?business_id=${encodeURIComponent(businessId)}`)
      .then((data: BusinessManagementSchema) => { if (active) setSchema({businessId,data}); })
      .catch(() => { if(active)setSchemaError(businessId); });
    return () => { active = false; };
  }, [businessId,reload]);
  useEffect(() => {
    if (!businessId) return;
    const controller = new AbortController();
    setDirectory(null);
    const token = browserBearerToken();
    fetch(`/api/operator/business-members?business_id=${encodeURIComponent(businessId)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw new Error('directory_unavailable');
      const data: { members: Member[] } = await response.json();
      if (!controller.signal.aborted) setDirectory({ businessId, members: data.members, error: false });
    }).catch(() => {
      if (!controller.signal.aborted) setDirectory({ businessId, members: [], error: true });
    });
    return () => controller.abort();
  }, [businessId, reload]);
  const current = directory?.businessId === businessId ? directory : null;
  const roleLabel = (role: string) => {
    switch (role) {
      case 'owner': return isRu ? 'Владелец' : 'Owner';
      case 'manager': return isRu ? 'Управляющий' : 'Manager';
      case 'admin': return isRu ? 'Администратор' : 'Administrator';
      case 'master': return isRu ? 'Мастер' : 'Practitioner';
      case 'member': return isRu ? 'Сотрудник' : 'Staff';
      case 'viewer': return isRu ? 'Наблюдатель' : 'Viewer';
      default: return isRu ? 'Участник' : 'Member';
    }
  };
  const currentSchema = businessId && schema?.businessId === businessId && schema.data.can_manage_team ? schema.data : null;
  return <DashboardSection title={isRu ? 'Пользователи бизнеса' : 'Business users'}
    actions={currentSchema && <Button type="button" variant="gold" aria-haspopup="dialog" onClick={event => {
      opener.current = event.currentTarget;
      setEditing(null);
      setAdding(true);
    }}>{isRu ? 'Добавить сотрудника' : 'Add staff member'}</Button>}>
    {businessId && currentSchema && <Dialog open={adding} onOpenChange={setAdding}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] w-11/12 max-w-xl overflow-y-auto rounded-xl p-4 sm:p-6 [&>button:last-child]:end-2 [&>button:last-child]:top-2 [&>button:last-child]:inline-grid [&>button:last-child]:size-10 [&>button:last-child]:place-items-center"
        closeLabel={isRu ? 'Закрыть' : 'Close'} onCloseAutoFocus={event => {
          event.preventDefault();
          const target = opener.current?.isConnected ? opener.current : resultRef.current;
          target?.focus();
        }}>
        <DialogHeader className="pr-10 text-left">
          <DialogTitle>{editing ? (isRu ? 'Изменить роль' : 'Change role') : (isRu ? 'Добавить сотрудника' : 'Add staff member')}</DialogTitle>
          <DialogDescription className="break-words">{businessName || currentSchema.profile.name || (isRu ? 'Выбранный бизнес' : 'Selected business')}</DialogDescription>
        </DialogHeader>
        <BusinessChangeForm key={`${businessId}:${editing?.id || 'new'}`} businessId={businessId} kind="team" schema={currentSchema} isRu={isRu}
        member={editing ? {name:editing.name,email:editing.email,role:(editing.access.find(grant=>grant.scope==='business') || editing.access[0])?.role || '',scope:(editing.access.find(grant=>grant.scope==='business') || editing.access[0])?.scope || 'business'} : undefined}
        onSaved={message => {
          setNotice({businessId,message});
          setAdding(false);
          setReload(value => value + 1);
          requestAnimationFrame(() => resultRef.current?.focus());
        }} />
      </DialogContent>
    </Dialog>}
    {notice?.businessId === businessId && <p ref={resultRef} tabIndex={-1} role="status" className="mb-4 text-sm">{notice.message}</p>}
    {schemaError === businessId && <div className="mb-4 space-y-2"><p className="text-sm text-muted-foreground">{isRu ? 'Управление сотрудниками временно недоступно.' : 'Staff management is temporarily unavailable.'}</p><Button type="button" variant="outline" onClick={() => setReload(value=>value+1)}>{isRu ? 'Повторить проверку доступа' : 'Retry access check'}</Button></div>}
    {!businessId ? <p className="text-sm text-muted-foreground">{isRu ? 'Выберите бизнес, чтобы увидеть его пользователей.' : 'Select a business to see its users.'}</p>
      : !current ? <p role="status">{isRu ? 'Загружаем пользователей…' : 'Loading users…'}</p>
      : current.error ? <div className="space-y-3">
        <p role="alert">{isRu ? 'Не удалось загрузить пользователей. Проверьте доступ к бизнесу и повторите попытку.' : 'Unable to load users. Check your business access and try again.'}</p>
        <Button variant="outline" onClick={() => setReload(value => value + 1)}>{isRu ? 'Повторить загрузку' : 'Retry'}</Button>
      </div>
      : current.members.length === 0 ? <p className="text-sm text-muted-foreground">
        {currentSchema ? (isRu ? 'В списке пока никого нет. Добавьте сотрудника, чтобы выдать доступ.' : 'No one is listed yet. Add a staff member to grant access.')
          : (isRu ? 'Пользователи не найдены.' : 'No users found.')}
      </p>
      : <ul className="divide-y divide-border">
        {current.members.map(member => <li key={member.id} className="grid gap-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_9rem] sm:items-center sm:gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <p className="min-w-0 break-words font-medium">{member.name || member.email || (isRu ? 'Без имени' : 'Unnamed user')}</p>
              <span className="text-xs text-muted-foreground">{member.is_active ? (isRu ? 'Активен' : 'Active') : (isRu ? 'Аккаунт отключён' : 'Account disabled')}</span>
            </div>
            {member.email && <p className="break-all text-sm text-muted-foreground">{member.email}</p>}
          </div>
          <ul className="min-w-0 space-y-1 text-sm text-muted-foreground">
            {member.access.map(grant => <li key={`${grant.scope}:${grant.role}`}>
              {roleLabel(grant.role)} · {grant.scope === 'network' ? (isRu ? 'Через сеть' : 'Via network') : (isRu ? 'Этот бизнес' : 'This business')}
            </li>)}
          </ul>
          {currentSchema && member.email && !member.access.some(grant=>grant.role==='owner') && <Button type="button" variant="ghost" className="justify-self-start sm:justify-self-end" aria-haspopup="dialog"
            aria-label={`${isRu ? 'Изменить роль' : 'Change role'}: ${member.name || member.email}`} onClick={event => {
              opener.current = event.currentTarget;
              setEditing(member);
              setAdding(true);
            }}>{isRu ? 'Изменить роль' : 'Change role'}</Button>}
        </li>)}
      </ul>}
  </DashboardSection>;
}
