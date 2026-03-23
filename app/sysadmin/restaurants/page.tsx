'use client';

import { useState, useEffect } from 'react';
import { Plus, Building2, MapPin, Trash2, Edit2, ExternalLink, ShieldAlert } from 'lucide-react';
import type { Restaurant } from '@/lib/types';
import { toast } from 'sonner';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function RestaurantsManagement() {
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [fetching, setFetching] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newOrgName, setNewOrgName] = useState('');
    const [newOrgAddress, setNewOrgAddress] = useState('');
    const [adminEmail, setAdminEmail] = useState('');
    const [adminPassword, setAdminPassword] = useState('');
    const [adminPin, setAdminPin] = useState('');
    const [creating, setCreating] = useState(false);

    const fetchRestaurants = async () => {
        try {
            const res = await fetch(`${BASE_URL}/api/restaurants`);
            if (res.ok) setRestaurants(await res.json());
        } catch {
            toast.error('Failed to fetch organizations');
        } finally {
            setFetching(false);
        }
    };

    useEffect(() => {
        fetchRestaurants();
    }, []);

    const handleCreateOrganization = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newOrgName || !adminEmail || !adminPassword || !adminPin) {
            toast.error('Please fill in all required fields');
            return;
        }
        setCreating(true);
        try {
            const res = await fetch(`${BASE_URL}/api/restaurants`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: newOrgName,
                    address: newOrgAddress,
                    admin_email: adminEmail,
                    admin_password: adminPassword,
                    admin_pin: adminPin
                }),
            });
            if (res.ok) {
                setNewOrgName('');
                setNewOrgAddress('');
                setAdminEmail('');
                setAdminPassword('');
                setAdminPin('');
                setShowCreateModal(false);
                fetchRestaurants();
                toast.success('Organization provisioned successfully');
            }
        } finally {
            setCreating(false);
        }
    };

    const handleDeleteRestaurant = async (id: string) => {
        if (!confirm('Are you sure? This will delete all users, orders, and data for this restaurant.')) return;
        try {
            const res = await fetch(`${BASE_URL}/api/restaurants/${id}`, { method: 'DELETE' });
            if (res.ok) {
                toast.success('Restaurant deleted');
                fetchRestaurants();
            }
        } catch {
            toast.error('Failed to delete restaurant');
        }
    };

    return (
        <div className="p-10 space-y-10">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                        Organizations
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 font-medium">Manage Multi-Tenant Restaurants</p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-3xl font-bold transition-all shadow-xl shadow-indigo-600/30 flex items-center gap-3 active:scale-95"
                >
                    <Plus className="w-5 h-5" />
                    Provision New Tenant
                </button>
            </div>

            {/* Stats Mini Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-white/50 dark:bg-white/5 backdrop-blur-xl p-6 rounded-[32px] border border-black/5 dark:border-white/5">
                    <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mb-1">Total Tenants</p>
                    <h3 className="text-2xl font-black text-gray-900 dark:text-white">{restaurants.length}</h3>
                </div>
            </div>

            {/* Grid of Restaurants */}
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-8">
                {fetching ? (
                    [1, 2, 3].map(i => (
                        <div key={i} className="h-64 bg-gray-200 dark:bg-white/5 rounded-[40px] animate-pulse" />
                    ))
                ) : restaurants.length === 0 ? (
                    <div className="col-span-full py-20 text-center bg-white dark:bg-white/5 rounded-[40px] border-2 border-dashed border-gray-200 dark:border-white/10">
                        <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 font-bold">No organizations found</p>
                    </div>
                ) : (
                    restaurants.map((org) => (
                        <div
                            key={org.id}
                            className="group bg-white dark:bg-[#1C1C1E] rounded-[40px] p-8 shadow-sm border border-gray-100 dark:border-white/5 hover:shadow-2xl hover:shadow-indigo-500/10 transition-all duration-500 relative overflow-hidden"
                        >
                            {/* Decorative Circle */}
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-indigo-500/5 rounded-full group-hover:scale-150 transition-transform duration-700" />

                            <div className="flex items-start justify-between relative mb-6">
                                <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-indigo-50 via-indigo-100 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 flex items-center justify-center font-black text-2xl text-indigo-600 shadow-inner">
                                    {org.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="p-3 rounded-2xl bg-gray-50 dark:bg-white/5 text-gray-400 hover:text-indigo-500 transition-colors">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                    <button
                                        onClick={() => handleDeleteRestaurant(org.id)}
                                        className="p-3 rounded-2xl bg-red-50 dark:bg-red-900/10 text-red-400 hover:text-red-500 transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-xl font-black text-gray-900 dark:text-white group-hover:text-indigo-600 transition-colors leading-tight">
                                        {org.name}
                                    </h3>
                                    <div className="flex items-center gap-2 text-gray-500 mt-1">
                                        <MapPin className="w-3.5 h-3.5" />
                                        <span className="text-xs font-medium">{org.address || 'Global Location'}</span>
                                    </div>
                                </div>

                                <div className="pt-6 border-t border-gray-50 dark:border-white/5 flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">Tenant ID</span>
                                        <span className="text-xs font-mono text-gray-500">{org.id.split('-')[0]}…</span>
                                    </div>
                                    <button className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold hover:bg-indigo-100 transition-colors">
                                        View Stats
                                        <ExternalLink className="w-3 h-3" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* ── Create Tenant Modal ── */}
            {showCreateModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setShowCreateModal(false)} />
                    <div className="relative bg-white dark:bg-[#1C1C1E] w-full max-w-lg rounded-[48px] shadow-2xl p-10 animate-in zoom-in-95 duration-200">
                        <div className="flex items-center gap-4 mb-8">
                            <div className="w-14 h-14 rounded-3xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                                <Plus className="w-8 h-8 text-white" />
                            </div>
                            <div>
                                <h2 className="text-2xl font-black text-gray-900 dark:text-white leading-tight">Provision Tenant</h2>
                                <p className="text-sm text-gray-500 font-medium italic">Auto-generates admin@ organization owner</p>
                            </div>
                        </div>

                        <form onSubmit={handleCreateOrganization} className="space-y-6">
                            <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Restaurant Name</label>
                                <input
                                    type="text"
                                    value={newOrgName}
                                    onChange={e => setNewOrgName(e.target.value)}
                                    placeholder="e.g. Blue Lagoon Fine Dining"
                                    className="w-full bg-gray-50 dark:bg-black border-2 border-transparent focus:border-indigo-500 rounded-3xl px-6 py-4 outline-none transition-all font-bold"
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Address / Notes</label>
                                <input
                                    type="text"
                                    value={newOrgAddress}
                                    onChange={e => setNewOrgAddress(e.target.value)}
                                    placeholder="e.g. 742 Evergreen Terrace"
                                    className="w-full bg-gray-50 dark:bg-black border-2 border-transparent focus:border-indigo-500 rounded-3xl px-6 py-4 outline-none transition-all font-bold"
                                />
                            </div>

                            <div className="pt-4 border-t border-gray-100 dark:border-white/5 space-y-4">
                                <p className="text-xs font-bold text-indigo-500 uppercase tracking-widest px-2">Administrator Account</p>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Admin Email</label>
                                        <input
                                            type="email"
                                            value={adminEmail}
                                            onChange={e => setAdminEmail(e.target.value)}
                                            placeholder="admin@restaurant.com"
                                            className="w-full bg-gray-50 dark:bg-black border-2 border-transparent focus:border-indigo-500 rounded-2xl px-5 py-3.5 outline-none transition-all font-bold text-sm"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Admin PIN (4 Digits)</label>
                                        <input
                                            type="text"
                                            maxLength={4}
                                            value={adminPin}
                                            onChange={e => setAdminPin(e.target.value.replace(/\D/g, ''))}
                                            placeholder="1234"
                                            className="w-full bg-gray-50 dark:bg-black border-2 border-transparent focus:border-indigo-500 rounded-2xl px-5 py-3.5 outline-none transition-all font-bold text-sm"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Admin Password</label>
                                    <input
                                        type="password"
                                        value={adminPassword}
                                        onChange={e => setAdminPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="w-full bg-gray-50 dark:bg-black border-2 border-transparent focus:border-indigo-500 rounded-2xl px-5 py-3.5 outline-none transition-all font-bold text-sm"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="pt-4 flex gap-4 text-center">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="flex-1 px-8 py-5 rounded-3xl bg-gray-100 dark:bg-white/5 font-black text-gray-500 hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={!newOrgName || creating}
                                    className="flex-[2] px-8 py-5 rounded-3xl bg-indigo-600 text-white font-black shadow-xl shadow-indigo-600/30 hover:bg-indigo-700 transition-all active:scale-95 disabled:opacity-50"
                                >
                                    {creating ? 'Provisioning...' : 'Complete Setup'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}
