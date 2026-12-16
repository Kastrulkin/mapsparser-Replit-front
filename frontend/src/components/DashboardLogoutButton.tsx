import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { workCoherenceCopy } from '@/i18n/workCoherenceCopy';
import { newAuth } from '@/lib/auth_new';
import { Button } from './ui/button';

interface DashboardLogoutButtonProps {
  mobile?: boolean;
  demoMode?: boolean;
}

export function DashboardLogoutButton({ mobile, demoMode }: DashboardLogoutButtonProps) {
  const { language } = useLanguage();
  const copy = workCoherenceCopy(language);
  const [state, setState] = useState<'idle' | 'pending' | 'retry'>('idle');

  async function signOut() {
    const demo = demoMode ?? newAuth.isDemoModeActive();
    setState('pending');
    try {
      await newAuth.signOut();
      window.location.replace(demo ? '/' : '/login');
    } catch {
      setState('retry');
    }
  }

  const label = state === 'retry' ? copy.retry + ' · ' + copy.logout : copy.logout;
  return (
    <Button
      type="button"
      variant="ghost"
      size={mobile ? 'default' : 'icon'}
      disabled={state === 'pending'}
      aria-busy={state === 'pending'}
      aria-label={label}
      onClick={signOut}
      className={mobile
        ? 'min-h-12 w-full justify-start gap-3 rounded-xl px-4 text-sm font-normal text-foreground'
        : 'text-muted-foreground transition-colors hover:bg-rose-50 hover:text-rose-500'}
    >
      <LogOut className="h-5 w-5" aria-hidden="true" />
      {mobile && <span>{label}</span>}
    </Button>
  );
}
