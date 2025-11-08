'use client';

import { useState, useEffect } from 'react';
import { useQuery, useInfiniteQuery } from '@tanstack/react-query';
import { getSynapses, getCurrentUser } from '@/lib/api';
import { Sidebar } from '@/components/sidebar';
import { SynapseCard } from '@/components/synapse-card';
import { SynapseType } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';

export default function DashboardPage() {
    const router = useRouter();
    const { theme, setTheme } = useTheme();
    const [selectedType, setSelectedType] = useState<SynapseType | null>(null);
    const [mounted, setMounted] = useState(false);

    // Mock user for development (bypass auth)
    const user = {
        _id: 'dev-user',
        email: 'dev@example.com',
        name: 'Developer',
        createdAt: new Date().toISOString()
    };
    const userLoading = false;

    // Infinite scroll for synapses
    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading: synapsesLoading,
        error: synapsesError,
    } = useInfiniteQuery({
        queryKey: ['synapses', selectedType],
        queryFn: ({ pageParam = 1 }) => getSynapses(pageParam, 12, selectedType || undefined),
        getNextPageParam: (lastPage, allPages) => {
            if (lastPage.synapses.length === 0) return undefined;
            return allPages.length + 1;
        },
        initialPageParam: 1,
        retry: false, // Don't retry on failure
    });

    // Handle scroll for infinite loading
    useEffect(() => {
        const handleScroll = () => {
            if (
                window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 500 &&
                hasNextPage &&
                !isFetchingNextPage
            ) {
                fetchNextPage();
            }
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Removed auth loading check - always show dashboard

    const allSynapses = data?.pages.flatMap((page) => page.synapses) || [];

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
            {/* Sidebar */}
            <Sidebar selectedType={selectedType} onTypeSelect={setSelectedType} />

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                {/* Top Bar */}
                <header className="sticky top-0 z-10 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 py-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                                {selectedType
                                    ? `${selectedType.charAt(0).toUpperCase() + selectedType.slice(1)}s`
                                    : 'All Synapses'}
                            </h1>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                Welcome back, {user.name || user.email}
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            {/* Theme Toggle */}
                            {mounted && (
                                <button
                                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                    aria-label="Toggle theme"
                                >
                                    {theme === 'dark' ? (
                                        <Sun className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                                    ) : (
                                        <Moon className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                                    )}
                                </button>
                            )}

                            {/* Quick Add Button */}
                            <button className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors">
                                <Plus className="w-5 h-5" />
                                <span className="font-medium">Quick Add</span>
                            </button>
                        </div>
                    </div>
                </header>

                {/* Content Grid */}
                <div className="p-8">
                    {synapsesLoading ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                    ) : synapsesError ? (
                        <div className="text-center py-20">
                            <p className="text-red-600 dark:text-red-400">
                                Error loading synapses. Please try again.
                            </p>
                        </div>
                    ) : allSynapses.length === 0 ? (
                        <div className="text-center py-20">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 mb-4">
                                <Plus className="w-8 h-8 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                No synapses yet
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">
                                Start capturing your ideas, articles, and bookmarks using the Chrome extension!
                            </p>
                        </div>
                    ) : (
                        <>
                            <AnimatePresence mode="popLayout">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {allSynapses.map((synapse) => (
                                        <SynapseCard
                                            key={synapse._id}
                                            synapse={synapse}
                                            onClick={() => router.push(`/synapse/${synapse._id}`)}
                                        />
                                    ))}
                                </div>
                            </AnimatePresence>

                            {/* Loading More Indicator */}
                            {isFetchingNextPage && (
                                <div className="flex justify-center py-8">
                                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                                </div>
                            )}

                            {/* End of Results */}
                            {!hasNextPage && allSynapses.length > 0 && (
                                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                                    You've reached the end!
                                </div>
                            )}
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}
