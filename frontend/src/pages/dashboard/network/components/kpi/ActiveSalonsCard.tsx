import { localizedNumberFormat } from "@/i18n/localizedNumberFormat";
import { useLanguage } from "@/i18n/LanguageContext.logic";
import { networkKpiCopy } from "./networkKpiCopy";
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { NetworkStats } from '../../data/mockData';
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface ActiveSalonsCardProps {
    stats: NetworkStats;
}

export const ActiveSalonsCard: React.FC<ActiveSalonsCardProps> = ({ stats }) => {
    const { language } = useLanguage();
    const [coverage, active, needsReview, offline, allOperating, reviewCount] = networkKpiCopy[language];
    const { totalSalons, activeSalons, problemSalons, offlineSalons } = stats;

    const data = [
        { name: active, value: activeSalons, color: '#10b981' },
        { name: needsReview, value: problemSalons, color: '#eab308' },
        { name: offline, value: offlineSalons, color: '#ef4444' },
    ];

    const number = localizedNumberFormat(language);

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{coverage}</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
                <div>
                    <div className="text-2xl font-bold">
                        <bdi>{number.format(activeSalons)}<span className="text-gray-400 text-lg">/{number.format(totalSalons)}</span></bdi>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                        {problemSalons > 0 ? reviewCount.replace('{count}', number.format(problemSalons)) : allOperating}
                    </p>
                </div>
                <div className="h-[50px] w-[50px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={15}
                                outerRadius={24}
                                paddingAngle={2}
                                dataKey="value"
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
};
