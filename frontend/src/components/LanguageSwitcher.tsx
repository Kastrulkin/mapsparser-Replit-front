import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Language, useLanguage } from '@/i18n/LanguageContext.logic';
import { isSupportedLanguage } from '@/i18n/languagePreference';
import { Globe } from 'lucide-react';

export const languages: { code: Language; name: string; flag: string }[] = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'el', name: 'Ελληνικά', flag: '🇬🇷' },
  { code: 'th', name: 'ไทย', flag: '🇹🇭' },
  { code: 'tr', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
  { code: 'ha', name: 'Hausa', flag: '🇳🇬' },
  { code: 'hy', name: 'Հայերեն', flag: '🇦🇲' },
  { code: 'kk', name: 'Қазақша', flag: '🇰🇿' },
];

const languageMenuLabels: Record<Language, string> = {
  ru: 'Язык', en: 'Language', es: 'Idioma', de: 'Sprache', fr: 'Langue',
  el: 'Γλώσσα', th: 'ภาษา', tr: 'Dil', ar: 'اللغة', ha: 'Harshe',
  hy: 'Լեզու', kk: 'Тіл',
};

export const LanguageSwitcher = () => {
  const { language, setLanguage } = useLanguage();
  const currentLang = languages.find(lang => lang.code === language) || languages[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2" aria-label={`${languageMenuLabels[language]} · ${currentLang.name}`}>
          <span aria-hidden="true" className="text-lg">{currentLang.flag}</span>
          <span className="hidden sm:inline" lang={currentLang.code}>{currentLang.name}</span>
          <Globe aria-hidden="true" className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={language} onValueChange={(value) => {
          if (isSupportedLanguage(value)) setLanguage(value);
        }}>
          {languages.map((lang) => (
            <DropdownMenuRadioItem key={lang.code} value={lang.code} className="gap-2 cursor-pointer">
              <span aria-hidden="true" className="text-lg">{lang.flag}</span>
              <span lang={lang.code}>{lang.name}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
