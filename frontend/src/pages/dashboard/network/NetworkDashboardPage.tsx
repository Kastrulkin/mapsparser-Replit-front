import { useLanguage } from "@/i18n/LanguageContext.logic";
import { salonTableCopy } from "./components/salonTableCopy";
import { timelineCopy } from "./components/timelineCopy";
import type { LocationAlert } from "./components/locationAlertCopy";
import { browserBearerToken } from '@/lib/browserSessionFetch';
import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import type { ControlScope } from '@/components/DashboardLayout';
import { DashboardHeader } from './components/DashboardHeader';
import { KPIGrid } from './components/KPIGrid';
import { AnalyticsTimeline, TimelinePeriodPreset } from './components/AnalyticsTimeline';
import { NetworkMap } from './components/NetworkMap';
import { SalonTable } from './components/SalonTable';
import { NetworkStats, SalonData } from './data/mockData';
import { DateRange } from "react-day-picker";
import { addDays, format } from "date-fns";

interface NetworkDashboardPageProps {
    embedded?: boolean;
    businessId?: string | null;
}

interface NetworkDashboardContext {
    currentBusinessId?: string | null;
    user?: { demo_mode?: boolean };
    onBusinessChange?: (businessId: string) => void;
    onControlScopeChange?: (scope: ControlScope) => void;
}

type ReviewDrilldownFilter = 'all' | 'negative' | 'needs_reply';

interface HealthResponse {
    success: boolean;
    data?: {
        locations_count: number;
        avg_rating: number;
        total_reviews: number;
        unanswered_reviews_count: number;
    };
}

interface MetricsHistoryResponse {
    history?: Array<{
        date: string;
        rating: number | null;
        reviews_count: number | null;
    }>;
}

interface NetworkLocation {
    id: string;
    name?: string;
    address?: string;
    geo_lat?: string;
    geo_lon?: string;
    rating?: string | number;
    reviews_count?: string | number;
    yandex_url?: string | null;
    website?: string | null;
    site?: string | null;
    is_network_parent?: boolean;
}

interface NetworkLocationsResponse {
    success: boolean;
    network_id?: string | null;
    locations?: NetworkLocation[];
}

interface LocationAlertsResponse {
    success: boolean;
    data?: {
        locations?: Array<{
            business_id: string;
            news_count?: number;
            unanswered_reviews_count?: number;
            alerts?: LocationAlert[];
        }>;
    };
}

export const NetworkDashboardPage: React.FC<NetworkDashboardPageProps> = ({ embedded = false, businessId }) => {
    const navigate = useNavigate();
    const { language } = useLanguage();
    const locationTitle = salonTableCopy[language][3];
    const businessTitle = timelineCopy[language][0];
    const dashboardContext = useOutletContext<NetworkDashboardContext>();
    const resolvedBusinessId = businessId || dashboardContext.currentBusinessId || null;
    const demoMode = Boolean(dashboardContext.user?.demo_mode);
    const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>();
    const [periodPreset, setPeriodPreset] = useState<TimelinePeriodPreset>('all');

    const [viewMode, setViewMode] = useState<'list' | 'map' | 'grid'>('list');
    const [crmConnected] = useState(false);
    const [health, setHealth] = useState<HealthResponse['data'] | null>(null);
    const [timeline, setTimeline] = useState<Array<{ date: string; rating: number; reviews: number }>>([]);
    const [loadedSalons, setSalons] = useState<SalonData[]>([]);
    const salons = useMemo(() => loadedSalons.map(salon => ({
        ...salon,
        name: salon.name.trim() ? salon.name : salon.id === resolvedBusinessId ? businessTitle : locationTitle,
    })), [businessTitle, loadedSalons, locationTitle, resolvedBusinessId]);

    const roundRating = (value: number) => {
        if (!Number.isFinite(value)) {
            return 0;
        }
        return Math.round(value * 100) / 100;
    };

    const metricsHistoryQuery = useMemo(() => {
        const params = new URLSearchParams();
        const today = new Date();

        if (periodPreset === 'month') {
            params.set('from', format(addDays(today, -30), 'yyyy-MM-dd'));
            params.set('to', format(today, 'yyyy-MM-dd'));
        } else if (periodPreset === 'quarter') {
            params.set('from', format(addDays(today, -90), 'yyyy-MM-dd'));
            params.set('to', format(today, 'yyyy-MM-dd'));
        } else if (periodPreset === 'custom') {
            if (customDateRange?.from) {
                params.set('from', format(customDateRange.from, 'yyyy-MM-dd'));
            }
            if (customDateRange?.to) {
                params.set('to', format(customDateRange.to, 'yyyy-MM-dd'));
            }
        }

        return params;
    }, [customDateRange, periodPreset]);

    useEffect(() => {
        const loadDashboard = async () => {
            if (!resolvedBusinessId) {
                setHealth(null);
                setTimeline([]);
                setSalons([]);
                return;
            }

            try {
                const token = browserBearerToken();
                const headers = { Authorization: `Bearer ${token || ''}` };

                const locationsRes = await fetch(`/api/business/${resolvedBusinessId}/network-locations`, { headers });
                const locationsJson: NetworkLocationsResponse = await locationsRes.json().catch(() => ({ success: false, locations: [] }));
                const locations = (locationsJson.locations || []).filter((location) => !location.is_network_parent);
                const networkId = String(locationsJson.network_id || '').trim();
                const isNetworkView = Boolean(networkId) && locations.length > 1;

                const mappedSalons: SalonData[] = locations.map((loc) => {
                    const lat = parseFloat(String(loc.geo_lat || '').replace(',', '.'));
                    const lon = parseFloat(String(loc.geo_lon || '').replace(',', '.'));
                    const rating = Number(loc.rating || 0);
                    const reviews = Number(loc.reviews_count || 0);
                    return {
                        id: loc.id,
                        name: loc.name || '',
                        address: loc.address || '—',
                        lat: Number.isFinite(lat) ? lat : NaN,
                        lon: Number.isFinite(lon) ? lon : NaN,
                        mapUrl: String(loc.yandex_url || '').trim() || null,
                        rating: roundRating(rating),
                        ratingTrend: 0,
                        status: rating < 4.2 ? 'problem' : 'active',
                        reviews: Number.isFinite(reviews) ? reviews : 0,
                        negativePercent: 0,
                        recentReviews: [],
                    };
                });

                const [healthRes, historyRes, alertsRes] = await Promise.all([
                    demoMode ? Promise.resolve(null) : fetch(
                        isNetworkView
                            ? `/api/network/health?network_id=${encodeURIComponent(networkId)}`
                            : `/api/network/health?business_id=${resolvedBusinessId}`,
                        { headers }
                    ),
                    fetch(
                        (() => {
                            const params = new URLSearchParams(metricsHistoryQuery);
                            if (isNetworkView) {
                                params.set('scope', 'network');
                            }
                            const query = params.toString();
                            return `/api/business/${resolvedBusinessId}/metrics-history${query ? `?${query}` : ''}`;
                        })(),
                        { headers }
                    ),
                    demoMode ? Promise.resolve(null) : fetch(
                        isNetworkView
                            ? `/api/network/locations-alerts?network_id=${encodeURIComponent(networkId)}`
                            : `/api/network/locations-alerts?business_id=${resolvedBusinessId}`,
                        { headers },
                    ),
                ]);

                const healthJson: HealthResponse = healthRes
                    ? await healthRes.json().catch(() => ({ success: false }))
                    : { success: false };
                const historyJson: MetricsHistoryResponse = await historyRes.json().catch(() => ({ history: [] }));
                const alertsJson: LocationAlertsResponse = alertsRes
                    ? await alertsRes.json().catch(() => ({ success: false }))
                    : { success: false };
                const attentionByBusiness = new Map(
                    (alertsJson.data?.locations || []).map((location) => [location.business_id, location]),
                );

                const salonsWithAttention = mappedSalons.map((salon) => {
                    const attention = attentionByBusiness.get(salon.id);
                    const attentionAlerts = attention?.alerts || [];
                    return {
                        ...salon,
                        status: attentionAlerts.length > 0 ? 'problem' : salon.status,
                        newsCount: Number(attention?.news_count || 0),
                        unansweredReviews: Number(attention?.unanswered_reviews_count || 0),
                        attentionAlerts,
                    } satisfies SalonData;
                });

                setHealth(healthJson.data || null);

                const timelinePoints = (historyJson.history || [])
                    .reverse()
                    .map((item) => ({
                        date: item.date ? new Date(item.date).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) : '—',
                        rating: Number(item.rating || 0),
                        reviews: Number(item.reviews_count || 0),
                    }));
                setTimeline(timelinePoints);

                if (salonsWithAttention.length === 0) {
                    const avgRating = Number(healthJson.data?.avg_rating || 0);
                    const totalReviews = Number(healthJson.data?.total_reviews || 0);
                    setSalons([{
                        id: resolvedBusinessId,
                        name: '',
                        address: '—',
                        lat: NaN,
                        lon: NaN,
                        mapUrl: null,
                        rating: avgRating,
                        ratingTrend: 0,
                        status: 'active',
                        reviews: totalReviews,
                        negativePercent: 0,
                        recentReviews: [],
                    }]);
                } else {
                    setSalons(salonsWithAttention);
                }
            } catch {
                setHealth(null);
                setTimeline([]);
                setSalons([]);
            }
        };

        loadDashboard();
    }, [demoMode, metricsHistoryQuery, resolvedBusinessId]);

    const stats: NetworkStats = useMemo(() => {
        const totalSalons = salons.length;
        const activeSalons = salons.filter((s) => s.status === 'active').length;
        const problemSalons = salons.filter((s) => s.status === 'problem').length;
        const offlineSalons = salons.filter((s) => s.status === 'offline').length;
        const ratings = salons.map((s) => s.rating).filter((r) => Number.isFinite(r) && r > 0).sort((a, b) => a - b);
        const averageRating = Number(health?.avg_rating || (ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0));
        const totalReviews = Number(health?.total_reviews || salons.reduce((sum, s) => sum + s.reviews, 0));
        const unanswered = Number(health?.unanswered_reviews_count || 0);
        const negativeFeedbackRatio = totalReviews > 0 ? Math.round((unanswered / totalReviews) * 100) : 0;

        const quantile = (arr: number[], q: number) => {
            if (!arr.length) return 0;
            const pos = (arr.length - 1) * q;
            const base = Math.floor(pos);
            const rest = pos - base;
            const next = arr[base + 1] ?? arr[base];
            return Number((arr[base] + rest * (next - arr[base])).toFixed(1));
        };

        const historyRatings = timeline.map((t) => t.rating).filter((v) => v > 0);
        const current = historyRatings[historyRatings.length - 1] || averageRating;
        const prev = historyRatings[historyRatings.length - 2] || current;
        const ratingTrend = prev > 0 ? Number((((current - prev) / prev) * 100).toFixed(1)) : 0;

        return {
            totalSalons,
            activeSalons,
            problemSalons,
            offlineSalons,
            averageRating: Number(averageRating.toFixed(1)),
            ratingTrend,
            ratingHistory: historyRatings.length ? historyRatings.map((value) => ({ value })) : [{ value: Number(averageRating.toFixed(1)) }],
            negativeFeedbackRatio,
            negativeFeedbackTrend: 0,
            retentionRate: undefined,
            retentionTrend: undefined,
            ratingDistribution: {
                p50: quantile(ratings, 0.5),
                p75: quantile(ratings, 0.75),
                p90: quantile(ratings, 0.9),
                p99: quantile(ratings, 0.99),
            },
        };
    }, [health, salons, timeline]);

    const isSingleBusinessView = useMemo(() => {
        const locationsCount = Number(health?.locations_count || 0);
        if (Number.isFinite(locationsCount) && locationsCount > 0) {
            return locationsCount <= 1;
        }
        return salons.length <= 1;
    }, [health?.locations_count, salons.length]);

    const handleOpenDashboard = (targetBusinessId: string) => {
        if (!targetBusinessId) return;
        const target = salons.find((salon) => salon.id === targetBusinessId);
        dashboardContext.onBusinessChange?.(targetBusinessId);
        dashboardContext.onControlScopeChange?.({
            kind: 'business',
            id: targetBusinessId,
            name: target?.name || locationTitle,
        });
        localStorage.setItem('selectedBusinessId', targetBusinessId);
        navigate('/dashboard/card');
    };

    const handleOpenReviewDrilldown = (targetBusinessId: string, filter: ReviewDrilldownFilter) => {
        if (!targetBusinessId) return;
        const target = salons.find((salon) => salon.id === targetBusinessId);
        dashboardContext.onBusinessChange?.(targetBusinessId);
        dashboardContext.onControlScopeChange?.({
            kind: 'business',
            id: targetBusinessId,
            name: target?.name || locationTitle,
        });
        localStorage.setItem('selectedBusinessId', targetBusinessId);
        const params = new URLSearchParams();
        params.set('tab', 'reviews');
        params.set('review_filter', filter);
        navigate(`/dashboard/card?${params.toString()}`);
    };

    if (embedded) {
        return (
            <div className="space-y-4" data-tour-target="network-locations-map">
                <NetworkMap
                    locations={salons}
                    onOpenDashboard={handleOpenDashboard}
                    onOpenReviewDrilldown={handleOpenReviewDrilldown}
                />
            </div>
        );
    }

    return (
        <div className="flex-1 space-y-4 p-8 pt-6">
            <DashboardHeader
                viewMode={viewMode}
                setViewMode={setViewMode}
                isSingleBusiness={isSingleBusinessView}
            />

            <div className="space-y-4">
                <KPIGrid stats={stats} crmConnected={crmConnected} />

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                    <AnalyticsTimeline
                        data={timeline}
                        periodPreset={periodPreset}
                        onPeriodPresetChange={setPeriodPreset}
                        customRange={customDateRange}
                        onCustomRangeChange={setCustomDateRange}
                    />
                    <NetworkMap
                        locations={salons}
                        onOpenDashboard={handleOpenDashboard}
                        onOpenReviewDrilldown={handleOpenReviewDrilldown}
                    />
                </div>

                <div className="space-y-4">
                    <SalonTable
                        salons={salons}
                        onOpenDashboard={handleOpenDashboard}
                        onOpenReviewDrilldown={handleOpenReviewDrilldown}
                    />
                </div>
            </div>
        </div>
    );
}
