import { timelineCopy } from "./timelineCopy";
import { useTheme } from '@/components/theme-provider.logic';
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { LayoutGrid, List, Map as MapIcon, Moon, Sun } from "lucide-react";
import React from 'react';

interface DashboardHeaderProps {
    viewMode: 'list' | 'map' | 'grid';
    setViewMode: (mode: 'list' | 'map' | 'grid') => void;
    isSingleBusiness?: boolean;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
    viewMode,
    setViewMode,
    isSingleBusiness = false
}) => {
    const { theme, setTheme } = useTheme();
    const { t, language } = useLanguage();
    const [business, monitoring] = timelineCopy[language];

    return (
        <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between space-y-0 pb-6 sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 py-4 border-b">

            {/* Metrics & Title */}
            <div>
                <h2 className="text-3xl font-bold tracking-tight">
                    {isSingleBusiness ? business : (t.networkOverview?.title || 'Обзор сети')}
                </h2>
                <p className="text-muted-foreground">
                    {isSingleBusiness ? monitoring : (t.networkOverview?.subtitle || 'Мониторинг показателей по всем точкам')}
                </p>
            </div>

            {/* Filters & Controls */}
            <div className="flex flex-wrap items-center gap-2">

                {/* Status Filter */}
                <Select defaultValue="all">
                    <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder={t.networkOverview?.status || 'Статус'} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t.networkOverview?.allLocations || 'Все точки'}</SelectItem>
                        <SelectItem value="active">{t.networkOverview?.activeOnly || 'Только активные'}</SelectItem>
                        <SelectItem value="problem">{t.networkOverview?.problems || 'Проблемные'}</SelectItem>
                        <SelectItem value="offline">{t.networkOverview?.offline || 'Оффлайн'}</SelectItem>
                    </SelectContent>
                </Select>

                {/* Region Filter */}
                <Select defaultValue="all_regions">
                    <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder={t.networkOverview?.region || 'Регион'} />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all_regions">{t.networkOverview?.allRegions || 'Все регионы'}</SelectItem>
                        <SelectItem value="spb">{t.networkOverview?.spb || 'Санкт-Петербург'}</SelectItem>
                        <SelectItem value="msk">{t.networkOverview?.moscow || 'Москва'}</SelectItem>
                    </SelectContent>
                </Select>

                {/* View Mode Toggles */}
                <div className="flex items-center border rounded-md p-1 bg-muted/20">
                    <Button
                        variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setViewMode('list')}
                    >
                        <List className="h-4 w-4" />
                    </Button>
                    <Button
                        variant={viewMode === 'map' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setViewMode('map')}
                    >
                        <MapIcon className="h-4 w-4" />
                    </Button>
                    <Button
                        variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setViewMode('grid')}
                    >
                        <LayoutGrid className="h-4 w-4" />
                    </Button>
                </div>

                {/* Theme Toggle */}
                <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setTheme(theme === "light" ? "dark" : "light")}
                >
                    <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                    <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                    <span className="sr-only">{t.networkOverview?.toggleTheme || 'Переключить тему'}</span>
                </Button>

            </div>
        </div>
    );
};
