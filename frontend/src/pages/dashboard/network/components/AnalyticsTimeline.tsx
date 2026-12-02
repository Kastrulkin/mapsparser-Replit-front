import { timelineCopy } from "./timelineCopy";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { cn } from "@/lib/utils";
import { CalendarIcon } from 'lucide-react';
import React from 'react';
import { DateRange } from "react-day-picker";
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
interface TimelinePoint {
    date: string;
    rating: number;
    reviews: number;
}

export type TimelinePeriodPreset = 'all' | 'month' | 'quarter' | 'custom';

const isTimelinePeriodPreset = (value: string): value is TimelinePeriodPreset =>
    value === 'all' || value === 'month' || value === 'quarter' || value === 'custom';

interface AnalyticsTimelineProps {
    data: TimelinePoint[];
    periodPreset: TimelinePeriodPreset;
    onPeriodPresetChange: (value: TimelinePeriodPreset) => void;
    customRange?: DateRange;
    onCustomRangeChange: (value: DateRange | undefined) => void;
}

export const AnalyticsTimeline: React.FC<AnalyticsTimelineProps> = ({
    data,
    periodPreset,
    onPeriodPresetChange,
    customRange,
    onCustomRangeChange,
}) => {
    const { t, language } = useLanguage();
    const [,, summary, period, all, month, quarter, custom, pick, previousMonth, nextMonth] = timelineCopy[language];
    const dateFormat = new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short', year: 'numeric' });
    const monthFormat = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' });
    const weekdayFormat = new Intl.DateTimeFormat(language, { weekday: 'short' });
    const timelineData = data.length > 0 ? data : [{ date: '—', rating: 0, reviews: 0 }];

    return (
        <Card className="col-span-4">
            <CardHeader>
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                        <CardTitle>{t.networkOverview?.performanceHistory || 'История показателей сети'}</CardTitle>
                        <CardDescription>{summary}</CardDescription>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <Select value={periodPreset} onValueChange={(value) => onPeriodPresetChange(isTimelinePeriodPreset(value) ? value : 'all')}>
                            <SelectTrigger aria-label={period} className="w-full sm:w-[220px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">{all}</SelectItem>
                                <SelectItem value="month">{month}</SelectItem>
                                <SelectItem value="quarter">{quarter}</SelectItem>
                                <SelectItem value="custom">{custom}</SelectItem>
                            </SelectContent>
                        </Select>
                        {periodPreset === 'custom' ? (
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full justify-start text-left font-normal sm:w-[260px]",
                                            !customRange?.from && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {customRange?.from ? (
                                            customRange.to ? (
                                                <>
                                                    {dateFormat.format(customRange.from)} -{" "}
                                                    {dateFormat.format(customRange.to)}
                                                </>
                                            ) : (
                                                dateFormat.format(customRange.from)
                                            )
                                        ) : (
                                            <span>{pick}</span>
                                        )}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="end">
                                    <Calendar
                                        initialFocus
                                        dir={language === 'ar' ? 'rtl' : 'ltr'}
                                        formatters={{
                                            formatCaption: date => monthFormat.format(date),
                                            formatWeekdayName: date => weekdayFormat.format(date),
                                        }}
                                        labels={{ labelPrevious: () => previousMonth, labelNext: () => nextMonth }}
                                        mode="range"
                                        defaultMonth={customRange?.from}
                                        selected={customRange}
                                        onSelect={onCustomRangeChange}
                                        numberOfMonths={2}
                                    />
                                </PopoverContent>
                            </Popover>
                        ) : null}
                    </div>
                </div>
            </CardHeader>
            <CardContent className="pl-2">
                <div className="h-[350px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={timelineData}>
                            <defs>
                                <linearGradient id="colorRating" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                </linearGradient>
                            </defs>

                            <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-muted" />
                            <XAxis
                                dataKey="date"
                                stroke="#888888"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                            />
                            <YAxis
                                yAxisId="left"
                                domain={[3, 5]}
                                orientation="left"
                                stroke="#888888"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                label={{ value: t.networkOverview?.rating || 'Рейтинг', angle: -90, position: 'insideLeft', style: { fill: '#888888' } }}
                            />
                            <YAxis
                                yAxisId="right"
                                orientation="right"
                                stroke="#888888"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                label={{ value: t.networkOverview?.reviews || 'Отзывы', angle: 90, position: 'insideRight', style: { fill: '#888888' } }}
                            />

                            {/* Risk Zones Background */}
                            <ReferenceArea yAxisId="left" y1={0} y2={3.8} fill="#fee2e2" fillOpacity={0.3} />
                            <ReferenceArea yAxisId="left" y1={3.8} y2={4.3} fill="#fef9c3" fillOpacity={0.3} />

                            <Tooltip
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                labelStyle={{ fontWeight: 'bold', color: '#333' }}
                            />
                            <Legend />

                            <Bar
                                yAxisId="right"
                                dataKey="reviews"
                                name={t.networkOverview?.reviewVolume || 'Объём отзывов'}
                                fill="#94a3b8"
                                barSize={20}
                                radius={[4, 4, 0, 0]}
                            />
                            <Line
                                yAxisId="left"
                                type="monotone"
                                dataKey="rating"
                                name={t.networkOverview?.avgRating || 'Средний рейтинг'}
                                stroke="#10b981"
                                strokeWidth={3}
                                dot={{ r: 4, strokeWidth: 2 }}
                                activeDot={{ r: 6 }}
                            />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
};
