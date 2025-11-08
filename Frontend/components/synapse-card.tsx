'use client';

import { Synapse } from '@/lib/types';
import { motion } from 'framer-motion';
import {
    FileText,
    ShoppingBag,
    Image as ImageIcon,
    StickyNote,
    CheckSquare,
    Video,
    ExternalLink,
    Calendar,
    Globe
} from 'lucide-react';
import { formatRelativeTime, extractDomain, formatPrice, getSynapseColor } from '@/lib/utils';
import Image from 'next/image';

interface SynapseCardProps {
    synapse: Synapse;
    onClick?: () => void;
}

export function SynapseCard({ synapse, onClick }: SynapseCardProps) {
    const CardWrapper = ({ children }: { children: React.ReactNode }) => (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            whileHover={{ y: -4 }}
            onClick={onClick}
            className="cursor-pointer bg-white dark:bg-gray-800 rounded-xl shadow-sm hover:shadow-lg transition-all duration-200 overflow-hidden border border-gray-200 dark:border-gray-700"
        >
            {children}
        </motion.div>
    );

    // Render based on type
    switch (synapse.type) {
        case 'product':
            return <ProductCard synapse={synapse} CardWrapper={CardWrapper} />;
        case 'article':
            return <ArticleCard synapse={synapse} CardWrapper={CardWrapper} />;
        case 'image':
            return <ImageCard synapse={synapse} CardWrapper={CardWrapper} />;
        case 'video':
            return <VideoCard synapse={synapse} CardWrapper={CardWrapper} />;
        case 'todo':
            return <TodoCard synapse={synapse} CardWrapper={CardWrapper} />;
        case 'note':
        default:
            return <NoteCard synapse={synapse} CardWrapper={CardWrapper} />;
    }
}

// Product Card - E-commerce style
function ProductCard({ synapse, CardWrapper }: any) {
    return (
        <CardWrapper>
            {/* Product Image */}
            {synapse.metadata.imageUrl && (
                <div className="relative h-48 bg-gray-100 dark:bg-gray-700">
                    <Image
                        src={synapse.metadata.imageUrl}
                        alt={synapse.title}
                        fill
                        className="object-cover"
                    />
                </div>
            )}

            <div className="p-4">
                {/* Type Badge */}
                <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${getSynapseColor('product')}`}>
                        <ShoppingBag className="w-3 h-3 inline mr-1" />
                        Product
                    </span>
                </div>

                {/* Product Name */}
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                    {synapse.title}
                </h3>

                {/* Price */}
                {synapse.metadata.price && (
                    <div className="text-2xl font-bold text-primary mb-2">
                        {formatPrice(synapse.metadata.price)}
                    </div>
                )}

                {/* Description */}
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-3">
                    {synapse.snippet}
                </p>

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{extractDomain(synapse.url)}</span>
                    <span>{formatRelativeTime(synapse.createdAt)}</span>
                </div>
            </div>
        </CardWrapper>
    );
}

// Article Card - Blog/news style
function ArticleCard({ synapse, CardWrapper }: any) {
    return (
        <CardWrapper>
            {/* Article Image */}
            {synapse.metadata.imageUrl && (
                <div className="relative h-40 bg-gray-100 dark:bg-gray-700">
                    <Image
                        src={synapse.metadata.imageUrl}
                        alt={synapse.title}
                        fill
                        className="object-cover"
                    />
                </div>
            )}

            <div className="p-4">
                {/* Type Badge */}
                <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs px-2 py-1 rounded-full ${getSynapseColor('article')}`}>
                        <FileText className="w-3 h-3 inline mr-1" />
                        Article
                    </span>
                </div>

                {/* Title */}
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                    {synapse.title}
                </h3>

                {/* Snippet */}
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3 mb-3">
                    {synapse.snippet}
                </p>

                {/* Author & Domain */}
                <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
                    {synapse.metadata.author && (
                        <span>by {synapse.metadata.author}</span>
                    )}
                    {synapse.url && (
                        <span className="flex items-center gap-1">
                            <Globe className="w-3 h-3" />
                            {extractDomain(synapse.url)}
                        </span>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatRelativeTime(synapse.createdAt)}
                    </span>
                    {synapse.url && (
                        <ExternalLink className="w-3 h-3" />
                    )}
                </div>
            </div>
        </CardWrapper>
    );
}

// Image Card - Gallery style
function ImageCard({ synapse, CardWrapper }: any) {
    return (
        <CardWrapper>
            {/* Image */}
            {synapse.metadata.imageUrl && (
                <div className="relative h-64 bg-gray-100 dark:bg-gray-700">
                    <Image
                        src={synapse.metadata.imageUrl}
                        alt={synapse.title}
                        fill
                        className="object-contain"
                    />
                </div>
            )}

            <div className="p-4">
                {/* Type Badge */}
                <span className={`text-xs px-2 py-1 rounded-full ${getSynapseColor('image')}`}>
                    <ImageIcon className="w-3 h-3 inline mr-1" />
                    Image
                </span>

                {/* Title */}
                {synapse.title && (
                    <h3 className="font-medium text-gray-900 dark:text-white mt-2 line-clamp-1">
                        {synapse.title}
                    </h3>
                )}

                {/* OCR Text Preview */}
                {synapse.content && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mt-2">
                        {synapse.content}
                    </p>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500 mt-3">
                    <span>{formatRelativeTime(synapse.createdAt)}</span>
                </div>
            </div>
        </CardWrapper>
    );
}

// Video Card - Media style
function VideoCard({ synapse, CardWrapper }: any) {
    const getVideoThumbnail = () => {
        if (synapse.metadata.videoId && synapse.metadata.platform === 'youtube') {
            return `https://img.youtube.com/vi/${synapse.metadata.videoId}/mqdefault.jpg`;
        }
        return synapse.metadata.imageUrl;
    };

    return (
        <CardWrapper>
            {/* Video Thumbnail */}
            <div className="relative h-48 bg-gray-900">
                {getVideoThumbnail() && (
                    <Image
                        src={getVideoThumbnail()!}
                        alt={synapse.title}
                        fill
                        className="object-cover"
                    />
                )}
                {/* Play Button Overlay */}
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                    <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center">
                        <Video className="w-8 h-8 text-white ml-1" />
                    </div>
                </div>
            </div>

            <div className="p-4">
                {/* Type Badge */}
                <span className={`text-xs px-2 py-1 rounded-full ${getSynapseColor('video')}`}>
                    <Video className="w-3 h-3 inline mr-1" />
                    Video
                </span>

                {/* Title */}
                <h3 className="font-semibold text-gray-900 dark:text-white mt-2 mb-2 line-clamp-2">
                    {synapse.title}
                </h3>

                {/* Description */}
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-3">
                    {synapse.snippet}
                </p>

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>{extractDomain(synapse.url)}</span>
                    <span>{formatRelativeTime(synapse.createdAt)}</span>
                </div>
            </div>
        </CardWrapper>
    );
}

// Note Card - Simple text style
function NoteCard({ synapse, CardWrapper }: any) {
    return (
        <CardWrapper>
            <div className="p-4">
                {/* Type Badge */}
                <span className={`text-xs px-2 py-1 rounded-full ${getSynapseColor('note')}`}>
                    <StickyNote className="w-3 h-3 inline mr-1" />
                    Note
                </span>

                {/* Title */}
                <h3 className="font-semibold text-gray-900 dark:text-white mt-3 mb-2">
                    {synapse.title}
                </h3>

                {/* Content */}
                <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-4">
                    {synapse.content}
                </p>

                {/* Tags if any */}
                {synapse.metadata.tags && synapse.metadata.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                        {synapse.metadata.tags.slice(0, 3).map((tag, i) => (
                            <span key={i} className="text-xs px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded">
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500 mt-4">
                    <span>{formatRelativeTime(synapse.createdAt)}</span>
                    {synapse.metadata.sourceApp && (
                        <span>{synapse.metadata.sourceApp}</span>
                    )}
                </div>
            </div>
        </CardWrapper>
    );
}

// Todo Card - Checklist style
function TodoCard({ synapse, CardWrapper }: any) {
    // Parse todos from content (assuming newline-separated)
    const todos = synapse.content.split('\n').filter((line: string) => line.trim());

    return (
        <CardWrapper>
            <div className="p-4">
                {/* Type Badge */}
                <span className={`text-xs px-2 py-1 rounded-full ${getSynapseColor('todo')}`}>
                    <CheckSquare className="w-3 h-3 inline mr-1" />
                    Todo
                </span>

                {/* Title */}
                <h3 className="font-semibold text-gray-900 dark:text-white mt-3 mb-3">
                    {synapse.title}
                </h3>

                {/* Todo Items */}
                <div className="space-y-2">
                    {todos.slice(0, 4).map((todo: string, i: number) => (
                        <div key={i} className="flex items-start gap-2 text-sm">
                            <div className="w-4 h-4 rounded border-2 border-gray-300 dark:border-gray-600 flex-shrink-0 mt-0.5" />
                            <span className="text-gray-600 dark:text-gray-400 line-clamp-1">{todo}</span>
                        </div>
                    ))}
                    {todos.length > 4 && (
                        <div className="text-xs text-gray-500 pl-6">
                            +{todos.length - 4} more items
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between text-xs text-gray-500 mt-4">
                    <span>{todos.length} items</span>
                    <span>{formatRelativeTime(synapse.createdAt)}</span>
                </div>
            </div>
        </CardWrapper>
    );
}
