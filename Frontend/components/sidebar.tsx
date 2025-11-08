'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
    Home,
    Search,
    MessageSquare,
    Settings,
    FileText,
    ShoppingBag,
    Image as ImageIcon,
    StickyNote,
    CheckSquare,
    Video,
    TrendingUp,
    LogOut,
    Brain
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getStats } from '@/lib/api';
import { SynapseType } from '@/lib/types';

interface NavItem {
    name: string;
    href: string;
    icon: any;
}

interface FilterItem {
    name: string;
    type: SynapseType | null;
    icon: any;
    color: string;
}

const mainNavigation: NavItem[] = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Search', href: '/search', icon: Search },
    { name: 'AI Chat', href: '/chat', icon: MessageSquare },
    { name: 'Settings', href: '/settings', icon: Settings },
];

const typeFilters: FilterItem[] = [
    { name: 'All Types', type: null, icon: TrendingUp, color: 'text-gray-600' },
    { name: 'Articles', type: 'article', icon: FileText, color: 'text-blue-600' },
    { name: 'Products', type: 'product', icon: ShoppingBag, color: 'text-green-600' },
    { name: 'Videos', type: 'video', icon: Video, color: 'text-red-600' },
    { name: 'Images', type: 'image', icon: ImageIcon, color: 'text-purple-600' },
    { name: 'Notes', type: 'note', icon: StickyNote, color: 'text-yellow-600' },
    { name: 'Todos', type: 'todo', icon: CheckSquare, color: 'text-indigo-600' },
];

interface SidebarProps {
    selectedType: SynapseType | null;
    onTypeSelect: (type: SynapseType | null) => void;
}

export function Sidebar({ selectedType, onTypeSelect }: SidebarProps) {
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);

    // Fetch stats
    const { data: stats } = useQuery({
        queryKey: ['stats'],
        queryFn: getStats,
        refetchInterval: 30000, // Refresh every 30s
    });

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleLogout = () => {
        localStorage.removeItem('token');
        window.location.href = '/login';
    };

    if (!mounted) return null;

    return (
        <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-screen sticky top-0">
            {/* Logo */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <Link href="/dashboard" className="flex items-center gap-2">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                        <Brain className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xl font-bold text-gray-900 dark:text-white">
                        Synapse
                    </span>
                </Link>
            </div>

            {/* Main Navigation */}
            <nav className="p-4 space-y-1">
                {mainNavigation.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={`
                flex items-center gap-3 px-3 py-2 rounded-lg transition-colors
                ${isActive
                                    ? 'bg-primary text-white'
                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                                }
              `}
                        >
                            <item.icon className="w-5 h-5" />
                            <span className="font-medium">{item.name}</span>
                        </Link>
                    );
                })}
            </nav>

            {/* Divider */}
            <div className="mx-4 border-t border-gray-200 dark:border-gray-700" />

            {/* Type Filters */}
            <div className="p-4 flex-1 overflow-y-auto">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Content Types
                </h3>
                <div className="space-y-1">
                    {typeFilters.map((filter) => {
                        const isSelected = selectedType === filter.type;
                        const Icon = filter.icon;

                        return (
                            <button
                                key={filter.name}
                                onClick={() => onTypeSelect(filter.type)}
                                className={`
                  w-full flex items-center justify-between px-3 py-2 rounded-lg transition-colors text-left
                  ${isSelected
                                        ? 'bg-gray-100 dark:bg-gray-700'
                                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                                    }
                `}
                            >
                                <div className="flex items-center gap-2">
                                    <Icon className={`w-4 h-4 ${filter.color}`} />
                                    <span className="text-sm text-gray-700 dark:text-gray-300">
                                        {filter.name}
                                    </span>
                                </div>
                                {stats && filter.type && (
                                    <span className="text-xs text-gray-500">
                                        {stats.byType[filter.type] || 0}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Stats Widget */}
            {stats && (
                <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                    <div className="bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg p-4">
                        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                            Your Statistics
                        </h3>
                        <div className="space-y-2">
                            <div className="flex justify-between items-center">
                                <span className="text-xs text-gray-600 dark:text-gray-400">Total Items</span>
                                <span className="text-sm font-bold text-primary">{stats.totalSynapses}</span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-xs text-gray-600 dark:text-gray-400">This Week</span>
                                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                    {stats.recentCount}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Logout Button */}
            <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                    <LogOut className="w-5 h-5" />
                    <span className="font-medium">Logout</span>
                </button>
            </div>
        </aside>
    );
}
