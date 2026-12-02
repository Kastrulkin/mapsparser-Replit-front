import { localizedNumberFormat } from "@/i18n/localizedNumberFormat";
import { useLanguage } from "@/i18n/LanguageContext.logic";
import { ratingDistributionCopy } from "./networkKpiCopy";
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NetworkStats } from '../../data/mockData';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

interface RatingDistributionCardProps {
    stats: NetworkStats;
}

export const RatingDistributionCard: React.FC<RatingDistributionCardProps> = ({ stats }) => {
    const { ratingDistribution } = stats;
    const { language } = useLanguage();
    const [title, median, explanation] = ratingDistributionCopy[language];
    const formatRating = localizedNumberFormat(language, { maximumFractionDigits: 2 });

    const getBarColor = (val: number) => {
        if (val >= 4.5) return "bg-emerald-500";
        if (val >= 4.0) return "bg-emerald-400"; // lighter green
        if (val >= 3.5) return "bg-yellow-400";
        return "bg-red-500";
    };

    const items = [
        { label: median, value: ratingDistribution.p50 },
        { label: 'P90', value: ratingDistribution.p90 },
        { label: 'P99', value: ratingDistribution.p99 },
    ];

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="flex items-center gap-2">
                    <CardTitle className="text-sm font-medium">{title}</CardTitle>
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger aria-label={explanation}><Info className="h-3 w-3 text-muted-foreground" /></TooltipTrigger>
                            <TooltipContent><p className="max-w-[200px] text-xs">{explanation}</p></TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-2">
                {items.map((item, idx) => (
                    <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs">
                            <span className="text-muted-foreground">{item.label}</span>
                            <span className="font-semibold">{formatRating.format(Number.isFinite(item.value) ? item.value : 0)} ⭐</span>
                        </div>
                        <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                            <div
                                className={`h-full rounded-full ${getBarColor(item.value)}`}
                                style={{ width: `${(item.value / 5) * 100}%` }}
                            />
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
};
