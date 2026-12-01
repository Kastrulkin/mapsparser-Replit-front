import { routeLoadingCopy } from "./i18n/routeLoadingCopy";
import { Suspense, useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { CurrencyProvider } from "./contexts/CurrencyContext";
import { LanguageProvider } from './i18n/LanguageContext';
import { useLanguage } from './i18n/LanguageContext.logic';
import PublicPartnershipOfferPage from "./pages/PublicPartnershipOfferPage";
import PublicSalesRoomPage from "./pages/PublicSalesRoomPage";

const RouteFallback = () => {
  const { language } = useLanguage();
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div role="status" className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm">
        {routeLoadingCopy[language].loading}
      </div>
    </div>
  );
};

const PublicOfferContent = () => {
  const { t } = useLanguage();

  useEffect(() => {
    document.title = t.pageTitle;
  }, [t.pageTitle]);

  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/room/:roomSlug" element={<PublicSalesRoomPage />} />
          <Route path="/:offerSlug" element={<PublicPartnershipOfferPage />} />
          <Route path="*" element={<PublicPartnershipOfferPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

const PublicOfferApp = () => (
  <LanguageProvider>
    <CurrencyProvider>
      <PublicOfferContent />
    </CurrencyProvider>
  </LanguageProvider>
);

export default PublicOfferApp;
