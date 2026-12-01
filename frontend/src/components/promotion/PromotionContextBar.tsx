import { pricingPageCopy } from "@/i18n/pricingPageCopy";
import { publicFaqPageCopy } from "@/i18n/publicFaqPageCopy";
import { publicMenuDetails } from "@/i18n/publicMenuCopy";
import { publicLeadCopy } from "@/i18n/publicLeadCopy";
import './promotion.css';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { promotionContent, promotionContextSearch, readPromotionDirection } from '@/content/promotionContent';
import { PromotionLeadDialog } from './PromotionLeadDialog';

export function PromotionContextBar() {
  const { language } = useLanguage();
  const location = useLocation();
  const direction = readPromotionDirection(location.search) || 'home';
  const page = promotionContent(language !== 'ru')[direction];
  const context = promotionContextSearch(location.search, direction, language);
  const [, , help, selected, discuss] = pricingPageCopy[language];
  const [, homeLabel, , , , , , , , back] = publicFaqPageCopy[language];
  const [maps, bloggers, partners] = publicMenuDetails[language];
  const serviceLabel = { home: homeLabel, maps, bloggers, partners }[direction];
  return <div className="border-b border-border bg-card">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
      <div><Link to={page.path + context} className="inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"><ArrowLeft className="rtl:rotate-180" size={15} aria-hidden="true" />{direction === 'home' ? homeLabel : `${back} · ${serviceLabel}`}</Link><p className="text-xs text-muted-foreground">{direction === 'home' ? help : selected}</p></div>
      <PromotionLeadDialog key={page.key} page={page} label={direction === 'home' ? publicLeadCopy[language][7] : discuss} />
    </div>
  </div>;
}
