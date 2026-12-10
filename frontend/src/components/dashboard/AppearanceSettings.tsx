import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { useTheme } from '@/components/theme-provider.logic';
import { Button } from '@/components/ui/button';

export function AppearanceSettings() {
    const { theme, setTheme } = useTheme();
    const { language } = useLanguage();
    const ru = language === 'ru';
    return <section aria-labelledby="appearance-title" className="rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1 basis-64">
                <h2 id="appearance-title" className="text-base font-semibold">{ru ? 'Внешний вид' : 'Appearance'}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{ru ? 'Светлая тема включена по умолчанию. Выбор сохраняется на этом устройстве для всех разделов кабинета.' : 'Light is the default. Your choice is saved on this device for all dashboard pages.'}</p>
            </div>
            <div role="group" aria-label={ru ? 'Тема оформления' : 'Color theme'} className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1.5">
                <Button type="button" variant={theme === 'light' ? 'default' : 'ghost'} aria-pressed={theme === 'light'} onClick={() => setTheme('light')} className="min-h-11 rounded-lg px-4">
                    <Sun aria-hidden="true" className="size-4" />{ru ? 'Светлая' : 'Light'}
                </Button>
                <Button type="button" variant={theme === 'dark' ? 'default' : 'ghost'} aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')} className="min-h-11 rounded-lg px-4">
                    <Moon aria-hidden="true" className="size-4" />{ru ? 'Тёмная' : 'Dark'}
                </Button>
            </div>
        </div>
    </section>;
}
