'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSynapseById, getRelatedSynapses, deleteSynapse } from '@/lib/api';
import { Sidebar } from '@/components/sidebar';
import { SynapseCard } from '@/components/synapse-card';
import { SynapseType } from '@/lib/types';
import {
    ArrowLeft,
    ExternalLink,
    Trash2,
    Share2,
    Calendar,
    Loader2,
    Globe,
    Image as ImageIcon,
    FileText,
    X,
} from 'lucide-react';
import Image from 'next/image';
import { formatFullDate, extractDomain, getSynapseIcon, formatPrice, getYouTubeEmbedUrl } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';

interface PageProps {
    params: {
        id: string;
    };
}

export default function SynapsePage({ params }: PageProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [selectedType, setSelectedType] = useState<SynapseType | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const { data: synapse, isLoading, error } = useQuery({
        queryKey: ['synapse', params.id],
        queryFn: () => getSynapseById(params.id),
    });

    const { data: related } = useQuery({
        queryKey: ['related', params.id],
        queryFn: () => getRelatedSynapses(params.id),
        enabled: !!synapse,
    });

    const deleteMutation = useMutation({
        mutationFn: () => deleteSynapse(params.id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['synapses'] });
            router.push('/dashboard');
        },
    });

    if (isLoading) {
        return (
            <div className="flex items-center justify-center h-screen">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error || !synapse) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center">
                    <p className="text-red-600 dark:text-red-400 mb-4">Synapse not found</p>
                    <button
                        onClick={() => router.push('/dashboard')}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
            {/* Sidebar */}
            <Sidebar selectedType={selectedType} onTypeSelect={setSelectedType} />

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                {/* Header */}
                <header className="sticky top-0 z-10 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 py-4">
                    <div className="flex items-center justify-between">
                        <button
                            onClick={() => router.back()}
                            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5" />
                            <span>Back</span>
                        </button>

                        <div className="flex items-center gap-2">
                            {synapse.url && (
                                <a
                                    href={synapse.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                    title="Open original"
                                >
                                    <ExternalLink className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                                </a>
                            )}
                            <button
                                className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                title="Share"
                            >
                                <Share2 className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                            </button>
                            <button
                                onClick={() => setShowDeleteConfirm(true)}
                                className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                title="Delete"
                            >
                                <Trash2 className="w-5 h-5 text-red-600" />
                            </button>
                        </div>
                    </div>
                </header>

                {/* Content */}
                <div className="p-8 max-w-5xl mx-auto">
                    {/* Main Card */}
                    <article className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden mb-8">
                        {/* Hero Image/Video */}
                        {synapse.type === 'video' && synapse.metadata.videoId && synapse.metadata.platform === 'youtube' && (
                            <div className="relative aspect-video bg-black">
                                <iframe
                                    src={getYouTubeEmbedUrl(synapse.metadata.videoId)}
                                    className="w-full h-full"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            </div>
                        )}

                        {synapse.type === 'image' && synapse.metadata.imageUrl && (
                            <div className="relative h-96 bg-gray-100 dark:bg-gray-700">
                                <Image
                                    src={synapse.metadata.imageUrl}
                                    alt={synapse.title}
                                    fill
                                    className="object-contain"
                                />
                            </div>
                        )}

                        {(synapse.type === 'article' || synapse.type === 'product') && synapse.metadata.imageUrl && (
                            <div className="relative h-72 bg-gray-100 dark:bg-gray-700">
                                <Image
                                    src={synapse.metadata.imageUrl}
                                    alt={synapse.title}
                                    fill
                                    className="object-cover"
                                />
                            </div>
                        )}

                        {/* Content */}
                        <div className="p-8">
                            {/* Type Badge */}
                            <div className="flex items-center gap-2 mb-4">
                                <span className="text-2xl">{getSynapseIcon(synapse.type)}</span>
                                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 uppercase">
                                    {synapse.type}
                                </span>
                            </div>

                            {/* Title */}
                            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                                {synapse.title}
                            </h1>

                            {/* Metadata */}
                            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-6">
                                {synapse.url && (
                                    <div className="flex items-center gap-1">
                                        <Globe className="w-4 h-4" />
                                        <span>{extractDomain(synapse.url)}</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1">
                                    <Calendar className="w-4 h-4" />
                                    <span>{formatFullDate(synapse.createdAt)}</span>
                                </div>
                                {synapse.metadata.author && (
                                    <span>by {synapse.metadata.author}</span>
                                )}
                            </div>

                            {/* Price (for products) */}
                            {synapse.type === 'product' && synapse.metadata.price && (
                                <div className="mb-6">
                                    <div className="text-3xl font-bold text-primary mb-2">
                                        {formatPrice(synapse.metadata.price)}
                                    </div>
                                    {synapse.url && (
                                        <a
                                            href={synapse.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
                                        >
                                            Buy Now
                                            <ExternalLink className="w-4 h-4" />
                                        </a>
                                    )}
                                </div>
                            )}

                            {/* Content */}
                            <div className="prose prose-lg dark:prose-invert max-w-none">
                                {synapse.type === 'note' || synapse.type === 'todo' ? (
                                    <pre className="whitespace-pre-wrap font-sans text-gray-700 dark:text-gray-300">
                                        {synapse.content}
                                    </pre>
                                ) : (
                                    <ReactMarkdown>{synapse.content}</ReactMarkdown>
                                )}
                            </div>

                            {/* Tags */}
                            {synapse.metadata.tags && synapse.metadata.tags.length > 0 && (
                                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                                    <div className="flex flex-wrap gap-2">
                                        {synapse.metadata.tags.map((tag: string, i: number) => (
                                            <span
                                                key={i}
                                                className="px-3 py-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full text-sm"
                                            >
                                                #{tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </article>

                    {/* Related Synapses */}
                    {related && related.length > 0 && (
                        <section>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                                Related Content
                            </h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {related.map((item) => (
                                    <SynapseCard
                                        key={item._id}
                                        synapse={item}
                                        onClick={() => router.push(`/synapse/${item._id}`)}
                                    />
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            </main>

            {/* Delete Confirmation Modal */}
            {showDeleteConfirm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4">
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                            Delete Synapse?
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                            This action cannot be undone. This synapse will be permanently deleted.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowDeleteConfirm(false)}
                                className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => deleteMutation.mutate()}
                                disabled={deleteMutation.isPending}
                                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                            >
                                {deleteMutation.isPending ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                    <>
                                        <Trash2 className="w-4 h-4" />
                                        Delete
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
