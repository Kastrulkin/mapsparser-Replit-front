import { useLanguage } from "@/i18n/LanguageContext.logic";
import { urlWithLanguage } from "@/i18n/languagePreference";
import { routeErrorCopy } from "@/i18n/routeErrorCopy";
import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";

const NotFound = () => {
  const location = useLocation();
  const { language } = useLanguage();
  const { notFound, home } = routeErrorCopy[language];

  useEffect(() => {
    console.error(
      "404 Error: User attempted to access non-existent route:",
      location.pathname
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="text-center">
        <p className="text-4xl font-bold mb-4">404</p>
        <h1 className="text-xl text-gray-600 mb-4">{notFound}</h1>
        <Link to={urlWithLanguage("/", "", "", language)} className="text-blue-500 hover:text-blue-700 underline">
          {home}
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
