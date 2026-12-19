import { DashboardLogoutButton } from './DashboardLogoutButton';
import type { User } from '@/lib/auth_new';
import type { BusinessRecord } from '@/types/business';
import { ChevronDown, CircleHelp, LogIn, Settings, UserCircle } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCurrency } from '../contexts/CurrencyContext.logic';
import { useLanguage } from '../i18n/LanguageContext.logic';
import { getDashboardShellCopy } from '../i18n/dashboardShellCopy';
import { newAuth } from '../lib/auth_new';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { BusinessSwitcher } from './BusinessSwitcher';
import type { ControlScope } from './DashboardLayout';
import { LanguageSwitcher } from './LanguageSwitcher';
import { NetworkLocationsSwitcher } from './NetworkLocationsSwitcher';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle
} from './ui/alert-dialog';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger } from './ui/select';

interface DashboardHeaderProps {
  canOpenChat?: boolean;
  businesses?: BusinessRecord[];
  currentBusinessId?: string | null;
  onBusinessChange?: (businessId: string) => void;
  isSuperadmin?: boolean;
  user?: User;
  currentBusiness?: BusinessRecord;
  controlScope?: ControlScope | null;
  onControlScopeChange?: (scope: ControlScope) => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  canOpenChat,
  businesses = [],
  currentBusinessId,
  onBusinessChange,
  isSuperadmin = false,
  user: userProp,
  currentBusiness,
}) => {
  const { currency, setCurrency } = useCurrency();
  const { language } = useLanguage();
  const shellCopy = getDashboardShellCopy(language);
  const navigate = useNavigate();
  const location = useLocation();
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(userProp));
  const [currentUser, setCurrentUser] = useState<User | null>(userProp ?? null);

  const [profileOpen, setProfileOpen] = useState(false);
  const profile = language === 'ru' ? 'Мой профиль' : 'My profile';
  const help = language === 'ru' ? 'Помощь' : 'Help';
  const demoMode = Boolean(userProp?.demo_mode || currentUser?.demo_mode);

  useEffect(() => {
    const checkAuth = async () => {
      if (userProp) {
        setIsAuthenticated(true);
        setCurrentUser(userProp);
        return;
      }
      try {
        const user = await newAuth.getCurrentUser();
        setIsAuthenticated(!!user);
        setCurrentUser(user);
      } catch (error) {
        setIsAuthenticated(false);
        setCurrentUser(null);
      }
    };
    checkAuth();
  }, [userProp]);

  const handleLoginClick = () => {
    setShowLoginDialog(true);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card px-4 sm:px-6 lg:px-8">
      <div className="flex min-h-14 min-w-0 flex-wrap items-center justify-between gap-x-2 py-1">
        {/* Left Side: Context Switchers */}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 sm:gap-3">
          {demoMode && currentBusiness && (
            <div data-tour-target="network-switcher" className="min-w-0 truncate text-sm font-normal text-foreground">
              {currentBusiness.name}
            </div>
          )}
          {!demoMode && isSuperadmin && (
            <div data-tour-target="network-switcher" className="flex min-w-0 max-w-full flex-wrap items-center gap-2 [&>div]:max-w-full">
              <span className="hidden text-xs font-normal text-muted-foreground lg:inline-flex">
                SuperAdmin
              </span>
              <BusinessSwitcher
                businesses={businesses}
                currentBusinessId={currentBusinessId || undefined}
                onBusinessChange={onBusinessChange || (() => { })}
                isSuperadmin={isSuperadmin}
              />
            </div>
          )}

          {!demoMode && currentBusiness?.network_id && onBusinessChange && (
            <div className="min-w-0 max-w-full" data-tour-target="network-switcher">
              <NetworkLocationsSwitcher
                currentBusinessId={currentBusinessId || undefined}
                onLocationChange={onBusinessChange}
                allowedLocationIds={businesses.map(business => business.id)}
              />
            </div>
          )}

          {/* Fallback Title if no switchers active */}
          {!demoMode && !isSuperadmin && !currentBusiness?.network_id && currentBusiness && (
            <Popover key={location.key}>
              <PopoverTrigger asChild>
                <button type="button" className="flex min-h-11 min-w-0 max-w-full items-center gap-2 rounded-md text-left text-sm font-normal text-foreground hover:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="truncate">{currentBusiness.name}</span>
                  <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent align="start" className="max-w-[90vw] space-y-1 rounded-xl text-sm [overflow-wrap:anywhere]">
                <p>{currentBusiness.name}</p>
                {currentBusiness.address && <p className="text-muted-foreground">{currentBusiness.address}</p>}
                <Link className="inline-flex min-h-11 items-center underline underline-offset-4" to="/dashboard/profile">
                  {language === 'ru' ? 'Бизнес и команда' : 'Business and team'}
                </Link>
              </PopoverContent>
            </Popover>
          )}
        </div>

        {/* Right Side: Actions & Profile */}
        <div className="ml-auto flex shrink-0 items-center gap-1 text-muted-foreground">
          {/* Quick Actions for superadmins */}
          {currentUser?.is_superadmin && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate('/dashboard/bazich')}
              className="size-11 text-muted-foreground hover:bg-muted hover:text-foreground"
              title="Bazich Settings"
            >
              <Settings className="w-5 h-5" />
            </Button>
          )}

          <Popover key={location.key}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={help} title={help} className="size-11 rounded-full [&_svg]:size-6">
                <CircleHelp aria-hidden strokeWidth={1.5} />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="max-w-[90vw] rounded-xl text-sm" aria-label={help}>
              <p>{language === 'ru' ? 'Помощь LocalOS' : 'LocalOS support'}</p>
              {canOpenChat && <Link to="/dashboard/operator" className="flex min-h-11 items-center underline underline-offset-4">
                {language === 'ru' ? 'Задать вопрос в Чате' : 'Ask in Chat'}
              </Link>}
              <a href="mailto:info@localos.pro" className="flex min-h-11 items-center text-muted-foreground underline underline-offset-4">info@localos.pro</a>
            </PopoverContent>
          </Popover>
          {isAuthenticated && currentUser ? (
            <Popover open={profileOpen} onOpenChange={setProfileOpen}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="size-11 rounded-full [&_svg]:size-6" aria-label={profile} title={profile}>
                  <UserCircle aria-hidden strokeWidth={1.5} />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="max-w-[90vw] divide-y divide-border rounded-xl p-2 text-sm" aria-label={profile}>
                <Link to="/dashboard/profile?section=account" onClick={() => setProfileOpen(false)}
                  className="block rounded-lg px-4 py-3 hover:bg-muted">
                  {profile}
                  <span className="block text-xs text-muted-foreground [overflow-wrap:anywhere]">{currentUser.email}</span>
                </Link>
                <div className="flex flex-wrap items-center justify-between py-2">
                  <LanguageSwitcher />
                  <Select value={currency} onValueChange={value => { if (value === 'RUB' || value === 'USD' || value === 'EUR') setCurrency(value); }}>
                    <SelectTrigger aria-label={shellCopy.currency} className="min-h-11 w-24 border-0 bg-transparent">
                      {currency}
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RUB">₽ RUB</SelectItem>
                      <SelectItem value="USD">$ USD</SelectItem>
                      <SelectItem value="EUR">€ EUR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <DashboardLogoutButton demoMode={demoMode} mobile />
              </PopoverContent>
            </Popover>
          ) : (
            <Button
              onClick={handleLoginClick}
              className="rounded-xl bg-slate-900 text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow-md"
            >
              <LogIn className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Вход</span>
            </Button>
          )}
        </div>
      </div>

      <AlertDialog open={showLoginDialog} onOpenChange={setShowLoginDialog}>
        <AlertDialogContent className="glass-panel">
          <AlertDialogHeader>
            <AlertDialogTitle>Доступ к системе</AlertDialogTitle>
            <AlertDialogDescription>
              Для получения доступа к системе обратитесь к нам по электронной почте:
              <br />
              <a
                href="mailto:info@localos.pro"
                className="text-blue-600 hover:text-blue-800 underline font-medium"
              >
                info@localos.pro
              </a>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowLoginDialog(false)}>
              Понятно
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
};
