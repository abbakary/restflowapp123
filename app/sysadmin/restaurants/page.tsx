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
    const [editingOrg, setEditingOrg] = useState<Restaurant | null>(null);
    const [viewingOrg, setViewingOrg] = useState<Restaurant | null>(null);
    
    // Create form states
    const [newOrgName, setNewOrgName] = useState('');
    const [newOrgAddress, setNewOrgAddress] = useState('');
    const [adminEmail, setAdminEmail] = useState('');
    const [adminPassword, setAdminPassword] = useState('');
    const [adminPin, setAdminPin] = useState('');
    
    // Edit form states
    const [editName, setEditName] = useState('');
    const [editAddress, setEditAddress] = useState('');
    
    const [creating, setCreating] = useState(false);
    const [updating, setUpdating] = useState(false);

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

    const handleUpdateOrganization = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingOrg || !editName) return;
        
        setUpdating(true);
        try {
            const res = await fetch(`${BASE_URL}/api/restaurants/${editingOrg.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name: editName,
                    address: editAddress
                }),
            });
            if (res.ok) {
                setEditingOrg(null);
                fetchRestaurants();
                toast.success('Organization updated');
            }
        } catch {
            toast.error('Update failed');
        } finally {
            setUpdating(false);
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

    const startEditing = (org: Restaurant) => {
        setEditingOrg(org);
        setEditName(org.name);
        setEditAddress(org.address || '');
    };

    return (
        <div className="p-10 space-y-12 bg-gray-50/50 dark:bg-transparent min-h-full">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-5xl font-black tracking-tighter text-gray-900 dark:text-white mb-2">
                        Organizations
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 font-bold flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        Manage Multi-Tenant Restaurants
                    </p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="group bg-indigo-600 hover:bg-indigo-700 text-white px-10 py-5 rounded-[32px] font-black transition-all shadow-xl shadow-indigo-600/30 flex items-center gap-4 hover:scale-105 active:scale-95"
                >
                    <Plus className="w-6 h-6 transition-transform group-hover:rotate-90" />
                    Provision New Tenant
                </button>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-[#1C1C1E] p-8 rounded-[40px] border border-black/5 dark:border-white/5 shadow-sm flex items-center gap-6">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600">
                        <Building2 className="w-7 h-7" />
                    </div>
                    <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Total Active Tenants</p>
                        <h3 className="text-3xl font-black text-gray-900 dark:text-white">{restaurants.length}</h3>
                    </div>
                </div>
            </div>

            {/* Grid of Restaurants */}
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-10">
                {fetching ? (
                    [1, 2, 3].map(i => (
                        <div key={i} className="h-80 bg-gray-200 dark:bg-white/5 rounded-[48px] animate-pulse border border-black/5" />
                    ))
                ) : restaurants.length === 0 ? (
                    <div className="col-span-full py-32 text-center bg-white dark:bg-[#1C1C1E] rounded-[64px] border-4 border-dashed border-gray-100 dark:border-white/5">
                        <Building2 className="w-20 h-20 text-gray-200 dark:text-white/10 mx-auto mb-6" />
                        <p className="text-2xl font-black text-gray-400 dark:text-gray-500">No organizations found</p>
                        <button 
                            onClick={() => setShowCreateModal(true)}
                            className="mt-6 text-indigo-600 font-black uppercase tracking-widest text-sm hover:underline"
                        >
                            Provision your first tenant
                        </button>
                    </div>
                ) : (
                    restaurants.map((org) => (
                        <div
                            key={org.id}
                            className="group bg-white dark:bg-[#1C1C1E] rounded-[48px] p-10 shadow-sm border border-gray-100 dark:border-white/5 hover:shadow-2xl hover:shadow-indigo-500/15 transition-all duration-500 relative overflow-hidden"
                        >
                            {/* Decorative Elements */}
                            <div className="absolute -right-10 -top-10 w-40 h-40 bg-gradient-to-br from-indigo-500/10 to-purple-500/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-1000" />
                            <div className="absolute left-0 top-0 w-2 h-full bg-gradient-to-b from-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                            <div className="flex items-start justify-between relative mb-8">
                                <div className="w-20 h-20 rounded-[28px] bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center font-black text-3xl text-white shadow-xl shadow-indigo-500/20 group-hover:rotate-6 transition-transform">
                                    {org.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="flex items-center gap-3">
                                    <button 
                                        onClick={() => startEditing(org)}
                                        className="p-4 rounded-2xl bg-gray-50 dark:bg-white/5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all active:scale-90"
                                    >
                                        <Edit2 className="w-5 h-5" />
                                    </button>
                                    <button
                                        onClick={() => handleDeleteRestaurant(org.id)}
                                        className="p-4 rounded-2xl bg-red-50 dark:bg-red-900/10 text-red-400 hover:text-red-600 hover:bg-red-100 transition-all active:scale-90"
                                    >
                                        <Trash2 className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>

                            <div className="space-y-6 relative">
                                <div>
                                    <h3 className="text-2xl font-black text-gray-900 dark:text-white group-hover:text-indigo-600 transition-colors leading-tight mb-2">
                                        {org.name}
                                    </h3>
                                    <div className="flex items-center gap-3 text-gray-500 dark:text-gray-400">
                                        <div className="p-2 rounded-xl bg-gray-100 dark:bg-white/5">
                                            <MapPin className="w-4 h-4" />
                                        </div>
                                        <span className="text-sm font-bold truncate">{org.address || 'Global Headquarter'}</span>
                                    </div>
                                </div>

                                <div className="pt-8 border-t border-gray-100 dark:border-white/5 flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1">Tenant Hash</span>
                                        <span className="text-xs font-mono font-bold text-gray-400 bg-gray-50 dark:bg-black px-3 py-1.5 rounded-lg border border-gray-100 dark:border-white/5">
                                            {org.id.split('-')[0]}…
                                        </span>
                                    </div>
                                    <button 
                                        onClick={() => setViewingOrg(org)}
                                        className="group/btn flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-gray-900 dark:bg-white text-white dark:text-black text-xs font-black hover:scale-105 active:scale-95 transition-all shadow-lg"
                                    >
                                        Inspect
                                        <ExternalLink className="w-4 h-4 transition-transform group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* ── Edit Tenant Modal ── */}
            {editingOrg && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={() => setEditingOrg(null)} />
                    <div className="relative bg-white dark:bg-[#1C1C1E] w-full max-w-lg rounded-[48px] shadow-2xl p-12 animate-in slide-in-from-bottom-10 duration-300">
                        <div className="flex items-center gap-6 mb-10">
                            <div className="w-16 h-16 rounded-3xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center text-indigo-600">
                                <Edit2 className="w-8 h-8" />
                            </div>
                            <div>
                                <h2 className="text-3xl font-black text-gray-900 dark:text-white leading-tight">Update Tenant</h2>
                                <p className="text-sm text-gray-500 font-bold">Modifying organization meta-data</p>
                            </div>
                        </div>

                        <form onSubmit={handleUpdateOrganization} className="space-y-8">
                            <div className="space-y-3">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Display Name</label>
                                <input
                                    type="text"
                                    value={editName}
                                    onChange={e => setEditName(e.target.value)}
                                    className="w-full bg-gray-50 dark:bg-black border-2 border-transparent focus:border-indigo-500 rounded-3xl px-8 py-5 outline-none transition-all font-black text-lg"
                                    required
                                />
                            </div>
                            <div className="space-y-3">
                                <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Physical Address</label>
                                <input
                                    type="text"
                                    value={editAddress}
                                    onChange={e => setEditAddress(e.target.value)}
                                    className="w-full bg-gray-50 dark:bg-black border-2 border-transparent focus:border-indigo-500 rounded-3xl px-8 py-5 outline-none transition-all font-black"
                                />
                            </div>

                            <div className="pt-6 flex gap-6">
                                <button
                                    type="button"
                                    onClick={() => setEditingOrg(null)}
                                    className="flex-1 px-8 py-5 rounded-3xl bg-gray-100 dark:bg-white/5 font-black text-gray-500 hover:bg-gray-200 transition-all active:scale-95"
                                >
                                    Discard
                                </button>
                                <button
                                    type="submit"
                                    disabled={updating}
                                    className="flex-[2] px-8 py-5 rounded-3xl bg-indigo-600 text-white font-black shadow-xl shadow-indigo-600/30 hover:bg-indigo-700 transition-all active:scale-95"
                                >
                                    {updating ? 'Saving...' : 'Confirm Update'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* ── View Details Modal ── */}
            {viewingOrg && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={() => setViewingOrg(null)} />
                    <div className="relative bg-white dark:bg-[#1C1C1E] w-full max-w-2xl rounded-[64px] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        {/* Header Gradient */}
                        <div className="h-32 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 relative">
                             <button 
                                onClick={() => setViewingOrg(null)}
                                className="absolute right-8 top-8 w-10 h-10 bg-white/20 hover:bg-white/30 rounded-full flex items-center justify-center text-white transition-all active:scale-90"
                             >
                                <Plus className="w-6 h-6 rotate-45" />
                             </button>
                        </div>
                        
                        <div className="px-12 pb-12 relative">
                            <div className="w-32 h-32 rounded-[40px] bg-white dark:bg-[#1C1C1E] p-2 -mt-16 mb-6 shadow-xl relative z-10">
                                <div className="w-full h-full rounded-[32px] bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-black text-5xl text-white">
                                    {viewingOrg.name.charAt(0).toUpperCase()}
                                </div>
                            </div>

                            <div className="space-y-10">
                                <div>
                                    <h2 className="text-4xl font-black text-gray-900 dark:text-white tracking-tighter mb-2">{viewingOrg.name}</h2>
                                    <p className="text-gray-500 font-bold flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-indigo-500" />
                                        {viewingOrg.address || 'Global Context'}
                                    </p>
                                </div>

                                <div className="grid grid-cols-2 gap-8">
                                    <div className="space-y-1.5 p-6 rounded-[32px] bg-gray-50 dark:bg-black/20 border border-black/5">
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Platform Entry Date</p>
                                        <p className="text-lg font-black text-gray-900 dark:text-white">
                                            {new Date(viewingOrg.created_at).toLocaleDateString(undefined, { dateStyle: 'long' })}
                                        </p>
                                    </div>
                                    <div className="space-y-1.5 p-6 rounded-[32px] bg-gray-50 dark:bg-black/20 border border-black/5">
                                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Internal Serial</p>
                                        <p className="text-lg font-mono font-black text-indigo-600">
                                            {viewingOrg.id.split('-')[0].toUpperCase()}
                                        </p>
                                    </div>
                                </div>

                                <div className="p-8 rounded-[40px] bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-900/20 flex items-center justify-between">
                                    <div className="flex items-center gap-6">
                                        <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center text-white">
                                            <ShieldAlert className="w-7 h-7" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-black text-indigo-900 dark:text-indigo-100 uppercase tracking-tight">Security Protocol</p>
                                            <p className="text-xs font-bold text-indigo-600/60">Isolated Tenant Environment Active</p>
                                        </div>
                                    </div>
                                    <button 
                                        className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-black text-xs transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-600/30"
                                        onClick={() => {
                                            toast.info('Direct management dashboard coming soon');
                                        }}
                                    >
                                        Manage
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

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
