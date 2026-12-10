import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { newAuth } from '@/lib/auth_new';

const channels = { max: 'MAX', telegram: 'Telegram', email: 'Почта' };
const roles = { viewer: 'Просмотр', manager: 'Управление' };
type Invitation = { id?: string; url: string; expires_at?: string };

export function BusinessAccessInviteForm({ businessId }: { businessId: string }) {
  const [channel, setChannel] = useState<keyof typeof channels>('max');
  const [role, setRole] = useState<keyof typeof roles>('viewer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const path = '/superadmin/businesses/' + encodeURIComponent(businessId) + '/access-invitations';

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await action();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Не удалось подготовить доступ.');
    } finally {
      setBusy(false);
    }
  };

  const issue = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      const result: Invitation = await newAuth.makeRequest(path, {
        method: 'POST',
        body: JSON.stringify({ channel, role, name, ...(channel === 'email' && { email }) }),
      });
      setInvitation(result);
      setStatus('Ссылка готова.');
    });
  };

  const selectClass = 'w-full min-h-11 rounded-md border border-input bg-background px-3 text-sm focus-visible:outline focus-visible:outline-ring';
  return <section className="space-y-3 rounded-xl border p-4" aria-label="Персональный доступ">
    <h3 className="font-semibold">Пригласить в кабинет</h3>
    <p className="text-sm text-muted-foreground">Выберите, как клиент войдёт в свой аккаунт. Ссылку можно передать лично.</p>
    <form className="space-y-3" onSubmit={issue}>
      <fieldset disabled={busy || Boolean(invitation)} className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">Имя получателя<Input required maxLength={120} value={name} onChange={event => setName(event.target.value)} /></label>
        <label className="space-y-1 text-sm">Способ входа<select className={selectClass} value={channel} onChange={event => {
          const value = event.target.value;
          if (value === 'max' || value === 'telegram' || value === 'email') setChannel(value);
        }}>
          <option value="max">{channels.max}</option><option value="telegram">{channels.telegram}</option><option value="email">{channels.email}</option>
        </select></label>
        <label className="space-y-1 text-sm">Доступ<select className={selectClass} value={role} onChange={event => {
          setRole(event.target.value === 'manager' ? 'manager' : 'viewer');
        }}>
          <option value="viewer">{roles.viewer}</option><option value="manager">{roles.manager}</option>
        </select></label>
        {channel === 'email' && <label className="space-y-1 text-sm">Email получателя<Input type="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} /></label>}
      </fieldset>
      {!invitation && <Button type="submit" disabled={busy || !name.trim() || (channel === 'email' && !email.trim())}>
        {channel === 'email' ? 'Выдать доступ и создать ссылку' : 'Создать приглашение'}
      </Button>}
    </form>
    {invitation && <div className="space-y-2 border-t pt-3">
      <p className="text-sm">{name} · {channels[channel]} · {roles[role]}</p>
      {invitation.expires_at && <p className="text-sm text-muted-foreground">Одноразовая ссылка действует 7 дней.</p>}
      <Input readOnly value={invitation.url} aria-label="Персональная ссылка" onFocus={event => event.currentTarget.select()} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => void run(async () => {
          await navigator.clipboard.writeText(invitation.url);
          setStatus('Ссылка скопирована.');
        })}>Скопировать</Button>
        {invitation.id && <Button type="button" variant="outline" disabled={busy} onClick={() => void run(async () => {
          await newAuth.makeRequest(path + '/' + encodeURIComponent(invitation.id || ''), { method: 'DELETE' });
          setInvitation(null);
          setStatus('Ссылка отозвана.');
        })}>Отозвать ссылку</Button>}
        <Button type="button" variant="ghost" disabled={busy} onClick={() => { setInvitation(null); setStatus(''); }}>Готово</Button>
      </div>
    </div>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {status && <p role="status" className="text-sm">{status}</p>}
  </section>;
}
