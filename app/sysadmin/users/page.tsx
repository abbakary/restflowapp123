'use client';

import { useState, useEffect } from 'react';
import { Users, Search, Shield, Trash2, Mail, Building, Filter, MoreVertical } from 'lucide-react';
import type { User } from '@/lib/types';
import { toast } from 'sonner';

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export default function GlobalUsersManagement() {
    const [users, setUsers] = useState<User[]>([]);
    const [fetching, setFetching] = useState(true);
    const [search, setSearch] = useState('');

    const fetchUsers = async () => {
        try {
            const res = await fetch(`${BASE_URL}/api/platform/users`);
            if (res.ok) setUsers(await res.json());
        } catch {
            toast.error('Failed to fetch global users');
        } finally {
            setFetching(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const handleDeleteUser = async (id: string) => {
        if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
        try {
            const res = await fetch(`${BASE_URL}/api/platform/users/${id}`, { method: 'DELETE' });
            if (res.ok) {
                toast.success('User deleted successfully');
                fetchUsers();
            }
        } catch {
            toast.error('Failed to delete user');
        }
    };

    const filteredUsers = users.filter(u =>
        u.name.toLowerCase().includes(search.toLowerCase()) ||
        u.email?.toLowerCase().includes(search.toLowerCase()) ||
        u.role.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="p-10 space-y-10">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white">
                        Global Users
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 font-medium italic">Manage every identity across the platform</p>
                </div>

                <div className="relative group w-full md:w-96">
                    <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                    <input
                        type="text"
                        placeholder="Search by name, email or role..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full bg-white dark:bg-white/5 border-2 border-transparent focus:border-indigo-500 rounded-[32px] py-4 pl-14 pr-6 text-sm font-bold shadow-sm outline-none transition-all"
                    />
                </div>
            </div>

            {/* Users Table */}
            <div className="bg-white dark:bg-[#1C1C1E] rounded-[48px] overflow-hidden border border-gray-100 dark:border-white/5 shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50 dark:bg-black/20 text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                <th className="px-10 py-6">User Identity</th>
                                <th className="px-10 py-6">Role & Status</th>
                                <th className="px-10 py-6">Organization</th>
                                <th className="px-10 py-6">Contact</th>
                                <th className="px-10 py-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 dark:divide-white/5">
                            {fetching ? (
                                [1, 2, 3].map(i => (
                                    <tr key={i}>
                                        <td colSpan={5} className="px-10 py-8">
                                            <div className="h-6 bg-gray-100 dark:bg-white/5 rounded-full animate-pulse w-full" />
                                        </td>
                                    </tr>
                                ))
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-10 py-20 text-center text-gray-400 font-bold italic">
                                        No users found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((u) => (
                                    <tr key={u.id} className="group hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                                        <td className="px-10 py-6">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center font-black text-indigo-600 text-lg shadow-inner">
                                                    {u.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-black text-gray-900 dark:text-white leading-tight">{u.name}</p>
                                                    <p className="text-[10px] font-mono text-gray-400 mt-1">{u.id}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-10 py-6">
                                            <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${u.role === 'sysadmin'
                                                    ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 shadow-sm shadow-purple-500/10'
                                                    : 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400 shadow-sm shadow-indigo-500/10'
                                                }`}>
                                                {u.role === 'sysadmin' ? <Shield className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                                                {u.role}
                                            </span>
                                        </td>
                                        <td className="px-10 py-6">
                                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400 text-sm font-bold">
                                                <Building className="w-4 h-4 text-gray-400" />
                                                {u.restaurantId ? `Org Context Attached` : <span className="text-indigo-500 font-black">Global Platform</span>}
                                            </div>
                                        </td>
                                        <td className="px-10 py-6">
                                            <div className="flex items-center gap-2 text-gray-500 text-sm font-medium">
                                                <Mail className="w-4 h-4 opacity-50" />
                                                {u.email || '—'}
                                            </div>
                                        </td>
                                        <td className="px-10 py-6 text-right">
                                            <button
                                                onClick={() => handleDeleteUser(u.id)}
                                                className="p-3 bg-red-50 dark:bg-red-900/10 text-red-500 rounded-2xl opacity-0 group-hover:opacity-100 transition-all hover:scale-110 active:scale-95"
                                            >
                                                <Trash2 className="w-5 h-5" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
