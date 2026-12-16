import { DashboardLogoutButton } from './DashboardLogoutButton';
import { PreparedDot } from './PreparedCabinet';
import {
	BadgeDollarSign,
	BarChart3,
	Bot,
	Calendar,
	CircleEllipsis,
	DollarSign,
	FileText,
	Handshake,
	LayoutGrid,
	Map,
	Megaphone,
	Menu,
	MessageSquare,
	PanelLeftClose,
	PanelLeftOpen,
	Radar,
	Settings,
	Sparkles,
	TrendingUp,
	User,
	UsersRound,
	X,
} from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LocalOSLogo } from './LocalOSLogo';
import { featureFlags } from '../config/featureFlags';
import { useLanguage } from '../i18n/LanguageContext.logic';
import { getDashboardNavigationCopy } from '../i18n/dashboardNavigationCopy';
import { getDashboardShellCopy } from '../i18n/dashboardShellCopy';
import { getDemoWorkspaceCopy } from '../i18n/demoWorkspaceCopy';
import { cn } from '../lib/utils';
import { workDestinations, workNavigationCopy } from '@/lib/workNavigation';
import { Button } from './ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from './ui/tooltip';

const influencerNavigationCopy = {
  ru: { label: 'Инфлюенсеры', hint: 'Подберите местных авторов, согласуйте условия и следите за размещениями.' },
  en: { label: 'Creators', hint: 'Find local creators, agree terms, and track placements.' },
  fr: { label: 'Créateurs', hint: 'Trouvez des créateurs locaux, convenez des conditions et suivez les placements.' },
  es: { label: 'Creadores', hint: 'Encuentra creadores locales, acuerda las condiciones y sigue las publicaciones.' },
  el: { label: 'Δημιουργοί', hint: 'Βρείτε τοπικούς δημιουργούς, συμφωνήστε τους όρους και παρακολουθήστε τις δημοσιεύσεις.' },
  de: { label: 'Creator', hint: 'Finden Sie lokale Creator, stimmen Sie Bedingungen ab und verfolgen Sie Platzierungen.' },
  th: { label: 'ครีเอเตอร์', hint: 'ค้นหาครีเอเตอร์ท้องถิ่น ตกลงเงื่อนไข และติดตามการเผยแพร่' },
  ar: { label: 'صناع المحتوى', hint: 'اعثر على صناع محتوى محليين، اتفق على الشروط وتابع النشر.' },
  ha: { label: 'Masu ƙirƙira', hint: 'Nemo masu ƙirƙira na yankinku, ku amince da sharudda kuma ku bi wallafe-wallafe.' },
  tr: { label: 'İçerik üreticileri', hint: 'Yerel içerik üreticilerini bulun, koşulları kararlaştırın ve yayınları takip edin.' },
};

interface DashboardSidebarProps {
  isMobile?: boolean;
  onClose?: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  webTrackingAvailable?: boolean;
  unreadMenus?: string[];
}

export const DashboardSidebar: React.FC<DashboardSidebarProps> = ({
  isMobile = false,
  onClose,
  collapsed = false,
  onToggleCollapse,
  webTrackingAvailable = false,
  unreadMenus = [],
}) => {
  const location = useLocation();
  const { language } = useLanguage();
  const demoCopy = getDemoWorkspaceCopy(language).sidebar;
  const navigationCopy = getDashboardNavigationCopy(language);
  const shellCopy = getDashboardShellCopy(language);
  const firstDestination = useRef<HTMLAnchorElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const workCopy = workNavigationCopy(language);
  const icons: Record<string, typeof Calendar> = { today: Calendar, operator: Bot, maps: Map, content: FileText, partnerships: Handshake, influencers: UsersRound, upsells: BadgeDollarSign, automation: Sparkles, progress: TrendingUp, finance: DollarSign, profile: User, settings: Settings, more: CircleEllipsis };
  const menuItems = workDestinations.map(item => ({ ...item, label: workCopy.label(item.id), icon: icons[item.id] || LayoutGrid, tooltip: workCopy.label(item.id) }));

  const handleLinkClick = () => {
    if (isMobile) setIsOpen(false);
    if (isMobile && onClose) {
      onClose();
    }
  };

  const isActive = (path: string) => {
    if (path === '/dashboard/today') {
      return location.pathname === '/dashboard' || location.pathname === path;
    }
    if (path === '/dashboard/promotion') {
      return location.pathname === path || location.pathname.startsWith('/dashboard/promotion/');
    }
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const sidebarContent = (
    <div data-navigation="guided-v1" className={cn(
      "h-full flex flex-col border-r border-slate-200/70 transition-all duration-300",
      "bg-card/86 backdrop-blur-xl supports-[backdrop-filter]:bg-card/78",
      "shadow-[8px_0_32px_-20px_rgba(15,23,42,0.18)]"
    )}>
      {/* Logo Area */}
      <div className={cn("border-b border-slate-100", collapsed && !isMobile ? "px-3 py-5" : "p-6")}>
        <div className={cn("flex items-center gap-3", collapsed && !isMobile ? "justify-center" : "justify-between")}>
          <Link
            to="/dashboard/today"
            onClick={handleLinkClick}
            className={cn(
              "flex min-w-0 items-center gap-3 rounded-xl outline-none ring-blue-500/30 transition focus-visible:ring-2",
              collapsed && !isMobile ? "h-12 w-12 justify-center" : "overflow-hidden"
            )}
            aria-label="LocalOS"
          >
            <LocalOSLogo mark alt="" />
            {(!collapsed || isMobile) && <span className="truncate text-lg font-medium tracking-tight text-foreground"><span className="dark:hidden">LocalOS</span><span className="hidden dark:inline">LocalOS.pro</span></span>}
          </Link>
          {!isMobile && onToggleCollapse ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("shrink-0", collapsed && "hidden")}
              onClick={onToggleCollapse}
              aria-label={collapsed ? navigationCopy.expand : navigationCopy.collapse}
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </Button>
          ) : null}
        </div>
        {!isMobile && collapsed && onToggleCollapse ? (
          <div className="mt-3 flex justify-center">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onToggleCollapse}
              aria-label={navigationCopy.expand}
            >
              <PanelLeftOpen className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto p-4 custom-scrollbar">
        {menuItems.map((item, index) => {
          const Icon = item.icon;
          const active = isActive(item.path);
          const unread = unreadMenus.includes(item.id);
          return (
            <div key={item.id}>
            {menuItems[index - 1]?.group !== item.group ? <p className={cn("px-3 pb-1 pt-4 text-xs font-medium text-muted-foreground", collapsed && !isMobile && "sr-only")}>{workCopy.groups[item.group]}</p> : null}
            <Tooltip open={isMobile ? false : undefined}>
              <TooltipTrigger asChild>
                <Link
                  ref={isMobile && index === 0 ? firstDestination : undefined}
                  to={item.path}
                  aria-label={unread ? item.label + ' · Есть новые материалы' : item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={handleLinkClick}
                  data-tour-target={`nav-${item.id}`}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    collapsed && !isMobile ? "justify-center px-2 py-3 hover:translate-x-0" : "px-4 py-3",
                    active
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-foreground hover:bg-slate-100/90 hover:text-foreground"
                  )}
                >
                  <div className={cn(
                    "p-2 rounded-lg transition-colors duration-300",
                    active ? "bg-card/14 text-white" : "bg-transparent text-muted-foreground group-hover:bg-card group-hover:text-foreground"
                  )}>
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <span className={cn("tracking-wide", collapsed && !isMobile && "hidden")}>{item.label}</span>

                  {unread ? <span className="absolute right-2 top-2 inline-flex"><PreparedDot /></span> : active && (
                    <div className="absolute right-3 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-card/90" />
                  )}
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" className="max-w-xs text-xs leading-5">
                {item.tooltip}
              </TooltipContent>
            </Tooltip>
            </div>
          );
        })}
      </nav>
      {isMobile && (
        <div className="shrink-0 border-t border-border px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <DashboardLogoutButton mobile />
        </div>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button data-tour-target="mobile-menu" variant="ghost" className="flex min-h-14 w-16 flex-col gap-1 rounded-none p-1 text-xs md:hidden" aria-label={workCopy.menu}>
            <Menu className="h-5 w-5" aria-hidden="true" />
            <span>{workCopy.menu}</span>
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-72 p-0"
          onOpenAutoFocus={event => {
            if (firstDestination.current) {
              event.preventDefault();
              firstDestination.current.focus();
            }
          }}
          closeLabel={({ru:"Закрыть меню",en:"Close menu",fr:"Fermer le menu",es:"Cerrar menú",el:"Κλείσιμο μενού",de:"Menü schließen",th:"ปิดเมนู",ar:"إغلاق القائمة",ha:"Rufe menu",tr:"Menüyü kapat",hy:"Փակել ընտրացանկը",kk:"Мәзірді жабу"})[language]}
        >
          <SheetTitle className="sr-only">{workCopy.menu}</SheetTitle>
          <SheetDescription className="sr-only">{Object.values(workCopy.groups).join(" · ")}</SheetDescription>
          {sidebarContent}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <div className={cn("hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 z-30", collapsed ? "md:w-24" : "md:w-72")}>
      {sidebarContent}
    </div>
  );
};
