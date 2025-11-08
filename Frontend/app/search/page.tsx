'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import { searchSynapses } from '@/lib/api';
import { Sidebar } from '@/components/sidebar';
import { SynapseCard } from '@/components/synapse-card';
import { SynapseType } from '@/lib/types';
import { Search, Loader2, X, Filter, SlidersHorizontal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function SearchPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [query, setQuery] = useState(searchParams.get('q') || '');
    const [selectedType, setSelectedType] = useState<SynapseType | null>(null);
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState({
        dateFrom: '',
        dateTo: '',
        minScore: 0.5,
    });

    const searchMutation = useMutation({
        mutationFn: (searchQuery: string) =>
            searchSynapses({
                query: searchQuery,
                type: selectedType || undefined,
                limit: 50,
            }),
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (query.trim()) {
            searchMutation.mutate(query);
            // Update URL
            const params = new URLSearchParams();
            params.set('q', query);
            router.push(`/search?${params.toString()}`);
        }
    };

    const clearSearch = () => {
        setQuery('');
        searchMutation.reset();
    };

    // Keyboard shortcut: Cmd/Ctrl + K to focus search
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
                e.preventDefault();
                document.getElementById('search-input')?.focus();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    // Auto-search on mount if query param exists
    useEffect(() => {
        const q = searchParams.get('q');
        if (q) {
            searchMutation.mutate(q);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
            {/* Sidebar */}
            <Sidebar selectedType={selectedType} onTypeSelect={setSelectedType} />

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                {/* Search Header */}
                <header className="sticky top-0 z-10 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 py-6">
                    <div className="max-w-4xl mx-auto">
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
                            Search Synapses
                        </h1>

                        {/* Search Bar */}
                        <form onSubmit={handleSearch} className="relative">
                            <div className="relative">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <input
                                    id="search-input"
                                    type="text"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    placeholder="Search your second brain... (Cmd/Ctrl + K)"
                                    className="w-full pl-12 pr-24 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                                />
                                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-2">
                                    {query && (
                                        <button
                                            type="button"
                                            onClick={clearSearch}
                                            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-600 rounded"
                                        >
                                            <X className="w-4 h-4 text-gray-400" />
                                        </button>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={!query.trim() || searchMutation.isPending}
                                        className="px-4 py-1.5 bg-primary text-white rounded-md hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                                    >
                                        {searchMutation.isPending ? (
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                            <Search className="w-4 h-4" />
                                        )}
                                        Search
                                    </button>
                                </div>
                            </div>
                        </form>

                        {/* Filters Toggle */}
                        <div className="mt-4 flex items-center gap-3">
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                            >
                                <SlidersHorizontal className="w-4 h-4" />
                                Filters
                            </button>

                            {selectedType && (
                                <span className="px-3 py-1.5 text-sm bg-primary/10 text-primary rounded-lg">
                                    Type: {selectedType}
                                    <button
                                        onClick={() => setSelectedType(null)}
                                        className="ml-2 hover:text-primary/70"
                                    >
                                        <X className="w-3 h-3 inline" />
                                    </button>
                                </span>
                            )}
                        </div>

                        {/* Advanced Filters */}
                        <AnimatePresence>
                            {showFilters && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="mt-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg overflow-hidden"
                                >
                                    <div className="grid grid-cols-3 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                From Date
                                            </label>
                                            <input
                                                type="date"
                                                value={filters.dateFrom}
                                                onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                                                className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                To Date
                                            </label>
                                            <input
                                                type="date"
                                                value={filters.dateTo}
                                                onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                                                className="w-full px-3 py-2 rounded border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                Min Relevance: {filters.minScore}
                                            </label>
                                            <input
                                                type="range"
                                                min="0"
                                                max="1"
                                                step="0.1"
                                                value={filters.minScore}
                                                onChange={(e) => setFilters({ ...filters, minScore: parseFloat(e.target.value) })}
                                                className="w-full"
                                            />
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </header>

                {/* Results */}
                <div className="p-8">
                    {!searchMutation.data && !searchMutation.isPending ? (
                        <div className="text-center py-20">
                            <Search className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                                Start searching
                            </h3>
                            <p className="text-gray-600 dark:text-gray-400">
                                Use semantic search to find anything in your second brain
                            </p>
                        </div>
                    ) : searchMutation.isPending ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="w-8 h-8 animate-spin text-primary" />
                        </div>
                    ) : searchMutation.data && searchMutation.data.results.length === 0 ? (
                        <div className="text-center py-20">
                            <p className="text-gray-600 dark:text-gray-400">
                                No results found for "{query}"
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Results Count */}
                            <div className="mb-6">
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Found {searchMutation.data?.results.length} results for "{query}"
                                </p>
                            </div>

                            {/* Results Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {searchMutation.data?.results.map((result) => (
                                    <div key={result.synapse._id} className="relative">
                                        <SynapseCard
                                            synapse={result.synapse}
                                            onClick={() => router.push(`/synapse/${result.synapse._id}`)}
                                        />
                                        {/* Relevance Score */}
                                        <div className="absolute top-2 right-2 px-2 py-1 bg-white dark:bg-gray-800 rounded-full shadow-sm text-xs font-medium">
                                            {Math.round(result.score * 100)}% match
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}
