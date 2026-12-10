import { useEffect, useRef, useState } from 'react';
import { DashboardSection } from './DashboardPrimitives';
import { newAuth } from '@/lib/auth_new';
import { Button } from '@/components/ui/button';
import { BusinessChangeForm, type BusinessManagementSchema } from './BusinessChangeForm';

// Existing profile controls cover these fields. Any new registry field appears here.
const PROFILE_FIELDS = new Set(['name','business_type','address','city','website','working_hours','currency','timezone']);
export function BusinessAdditionalSettings({businessId,isRu}: {businessId:string | null;isRu:boolean}) {
  const [saved,setSaved] = useState<{businessId:string;data:BusinessManagementSchema} | null>(null);
  const [reload,setReload] = useState(0);
  const [failed,setFailed] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState('');
  const editButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    setSaved(null); setFailed(null); if (!businessId) return;
    let active = true;
    newAuth.makeRequest(`/operator/business-management?business_id=${encodeURIComponent(businessId)}`)
      .then((data:BusinessManagementSchema) => { if(active)setSaved({businessId,data}); }).catch(() => { if(active)setFailed(businessId); });
    return () => { active=false; };
  },[businessId,reload]);
  if (!businessId) return null;
  if (failed === businessId) return <DashboardSection title={isRu ? 'Дополнительные настройки бизнеса' : 'Additional business settings'}><p role="alert" className="mb-3 text-sm">{isRu ? 'Не удалось загрузить настройки.' : 'Unable to load settings.'}</p><Button variant="outline" onClick={()=>setReload(value=>value+1)}>{isRu ? 'Повторить загрузку' : 'Retry'}</Button></DashboardSection>;
  if (saved?.businessId !== businessId) return null;
  const fields = saved.data.fields.filter(field => !PROFILE_FIELDS.has(field.key));
  if (!fields.length) return null;
  return <DashboardSection title={isRu ? 'Контакты и настройки' : 'Contacts and settings'}
    actions={saved.data.can_edit && !editing && <Button ref={editButton} type="button" variant="outline" onClick={() => {setNotice('');setEditing(true);}}>
      {isRu ? 'Редактировать контакты и настройки' : 'Edit contacts and settings'}
    </Button>}>
    {notice && <p role="status" className="mb-3 text-sm text-muted-foreground">{notice}</p>}
    {saved.data.can_edit && editing ? <>
      <BusinessChangeForm key={`${businessId}:${reload}`} businessId={businessId} kind="settings" schema={saved.data} fields={fields} isRu={isRu}
        onSaved={message => {setNotice(message);setEditing(false);setReload(value=>value+1);}} />
      <Button type="button" variant="ghost" className="mt-2" onClick={() => {
        setEditing(false);
        requestAnimationFrame(() => editButton.current?.focus());
      }}>{isRu ? 'Закрыть редактирование' : 'Close editor'}</Button>
    </> : <dl className="divide-y divide-border text-sm">{fields.map(field => <div key={field.key}
      className="grid gap-1 py-3 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-muted-foreground">{field.label}</dt><dd className="min-w-0 break-words font-medium">
        {saved.data.profile.values[field.key] || <span className="font-normal text-muted-foreground">{isRu ? 'Не указано' : 'Not set'}</span>}
      </dd></div>)}</dl>}
  </DashboardSection>;
}
