'use client';

import { useState, useEffect } from 'react';
import {
    Building2,
    Users,
    CreditCard,
    TrendingUp,
    Server,
    Activity,
    Plus,
    Globe,
    ArrowUpRight
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface PlatformStats {
    total_tenants: number;
    total_users: number;
    total_orders: number;
    total_revenue: number;
}

export default function PlatformDashboard() {
    const router = useRouter();
    const [stats, setStats] = useState<PlatformStats | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchStats = async () => {
        try {
            const res = await fetch(`${BASE_URL}/api/platform/stats`);
            if (res.ok) setStats(await res.json());
        } catch {
            toast.error('Failed to load platform statistics');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    const kpis = [
        {
            label: 'Active Tenants',
            value: stats?.total_tenants || 0,
            icon: Building2,
            color: 'from-blue-500 to-indigo-600',
            description: 'Connected organizations'
        },
        {
            label: 'Platform Users',
            value: stats?.total_users || 0,
            icon: Users,
            color: 'from-purple-500 to-pink-600',
            description: 'Active staff accounts'
        },
        {
            label: 'Total Orders',
            value: stats?.total_orders || 0,
            icon: Activity,
            color: 'from-orange-500 to-red-600',
            description: 'Across all locations'
        },
        {
            label: 'Global Revenue',
            value: `$${(stats?.total_revenue || 0).toLocaleString()}`,
            icon: TrendingUp,
            color: 'from-emerald-500 to-teal-600',
            description: 'Combined processing'
        },
    ];

    return (
        <div className="p-10 space-y-10">

            {/* ── Welcome Header ── */}
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-4xl font-black tracking-tighter text-gray-900 dark:text-white mb-2">
                        Platform Overview
                    </h1>
                    <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                        <p className="text-xs font-black text-emerald-600 uppercase tracking-widest">Systems Operational</p>
                    </div>
                </div>
                <div className="hidden md:flex items-center gap-4 bg-white/50 dark:bg-white/5 backdrop-blur-xl px-6 py-4 rounded-3xl border border-black/5 dark:border-white/5 shadow-sm">
                    <Server className="w-5 h-5 text-gray-400" />
                    <div className="flex flex-col">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter leading-none">Main DB Status</span>
                        <span className="text-sm font-black text-gray-900 dark:text-white leading-none mt-1">Healthy</span>
                    </div>
                </div>
            </div>

            {/* ── KPI Grid ── */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-8">
                {kpis.map((kpi, i) => (
                    <div
                        key={i}
                        className="group relative bg-white dark:bg-[#1C1C1E] rounded-[48px] p-8 shadow-sm border border-gray-100 dark:border-white/5 overflow-hidden hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-500"
                    >
                        <div className={`absolute -right-6 -top-6 w-32 h-32 bg-gradient-to-br ${kpi.color} opacity-0 group-hover:opacity-10 dark:group-hover:opacity-20 rounded-full blur-3xl transition-opacity duration-500`} />

                        <div className={`w-14 h-14 rounded-3xl bg-gradient-to-br ${kpi.color} flex items-center justify-center mb-6 shadow-lg shadow-black/10`}>
                            <kpi.icon className="w-7 h-7 text-white" />
                        </div>

                        <p className="text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-1">{kpi.label}</p>
                        <h3 className="text-4xl font-black text-gray-900 dark:text-white tracking-tighter mb-2">
                            {loading ? '—' : kpi.value}
                        </h3>
                        <p className="text-xs font-bold text-gray-400 italic">{kpi.description}</p>

                        <div className="mt-8 pt-6 border-t border-gray-50 dark:border-white/5 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest flex items-center gap-1">
                                View Detail <ArrowUpRight className="w-3 h-3" />
                            </span>
                        </div>
                    </div>
                ))}
            </div>

            {/* ── Quick Actions ── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[48px] p-10 border border-gray-100 dark:border-white/5 shadow-sm space-y-8">
                    <h2 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-4">
                        <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-500">
                            <Plus className="w-6 h-6" />
                        </div>
                        Direct Provisioning
                    </h2>
                    <p className="text-gray-500 font-medium">Quickly launch a new restaurant instance and invite owners.</p>
                    <button
                        onClick={() => window.location.href = '/sysadmin/restaurants'}
                        className="w-full py-5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-[32px] font-black text-lg transition-all shadow-xl shadow-indigo-600/20"
                    >
                        Go to Tenant Manager
                    </button>
                </div>

                <div className="bg-gradient-to-br from-indigo-900 to-purple-900 dark:from-black/40 dark:to-indigo-900/20 rounded-[48px] p-10 shadow-sm relative overflow-hidden border border-white/5">
                    <div className="absolute right-0 bottom-0 opacity-10">
                        <Globe className="w-64 h-64 -mb-10 -mr-10" />
                    </div>
                    <h2 className="text-2xl font-black text-white flex items-center gap-4 relative">
                        Global Security
                    </h2>
                    <p className="text-indigo-100/60 font-medium mt-4 relative max-w-sm">Every identity on the platform is guarded by multi-tenant isolation policies.</p>
                    <div className="mt-8 flex gap-4 relative">
                        <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest border border-white/10">JWT Guarded</div>
                        <div className="bg-white/10 backdrop-blur-md px-4 py-2 rounded-2xl text-[10px] font-black text-white uppercase tracking-widest border border-white/10">Tenant Segregated</div>
                    </div>
                </div>
            </div>

        </div>
    );
}
