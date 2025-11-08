import React, { useState, useEffect } from 'react';
import {
    Brain,
    Bookmark,
    Loader2,
    CheckCircle2,
    AlertCircle,
    ExternalLink,
    RefreshCw,
    Camera,
    Video,
    X,
    Send,
    Eye,
    Edit3,
    Globe,
    ShieldAlert,
} from 'lucide-react';

interface ConnectionStatus {
    connected: boolean;
    queueCount: number;
}

interface CaptureState {
    loading: boolean;
    success: boolean;
    error: string | null;
}

interface CapturePreview {
    type: 'bookmark' | 'screenshot' | 'video' | 'note' | 'crawl';
    title: string;
    url: string;
    context: string;
    content?: string;
    isSensitive?: boolean;
    sensitiveReason?: string;
    metadata: {
        thumbnail?: string;
        description?: string;
        author?: string;
        duration?: string;
        price?: string;
        favicon?: string;
        domain?: string;
        screenshot?: string;
        pageContent?: string;
        headings?: string[];
        links?: number;
        isSensitiveSite?: boolean;
    };
}

const Popup: React.FC = () => {
    const [captureContext, setCaptureContext] = useState('');
    const [showPreview, setShowPreview] = useState(false);
    const [preview, setPreview] = useState<CapturePreview | null>(null);
    const [captureState, setCaptureState] = useState<CaptureState>({
        loading: false,
        success: false,
        error: null,
    });
    const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>({
        connected: false,
        queueCount: 0,
    });
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [authLoading, setAuthLoading] = useState(true);

    useEffect(() => {
        checkAuth();
        checkConnection();
        checkQueue();
    }, []);

    const checkAuth = async () => {
        const data = await chrome.storage.local.get('token');
        setIsAuthenticated(!!data.token);
        setAuthLoading(false);
    };

    const checkConnection = async () => {
        const response = await chrome.runtime.sendMessage({ type: 'getConnectionStatus' });
        setConnectionStatus((prev) => ({ ...prev, connected: response.connected }));
    };

    const checkQueue = async () => {
        const data = await chrome.storage.local.get('captureQueue');
        const queue = data.captureQueue || [];
        setConnectionStatus((prev) => ({ ...prev, queueCount: queue.length }));
    };

    const extractPageMetadata = async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        // Inject script to extract comprehensive metadata
        const results = await chrome.scripting.executeScript({
            target: { tabId: tab.id! },
            func: () => {
                const getMetaContent = (name: string) => {
                    const meta = document.querySelector(`meta[name="${name}"], meta[property="${name}"], meta[property="og:${name}"], meta[name="twitter:${name}"]`);
                    return meta?.getAttribute('content') || '';
                };

                const getSchema = (type: string) => {
                    try {
                        const script = document.querySelector('script[type="application/ld+json"]');
                        if (script) {
                            const data = JSON.parse(script.textContent || '');
                            if (data['@type'] === type || (Array.isArray(data) && data.some((x: any) => x['@type'] === type))) {
                                return data;
                            }
                        }
                    } catch (e) { /* ignore */ }
                    return null;
                };

                // Auto-detect site type
                const url = window.location.href;
                const domain = window.location.hostname.toLowerCase();
                let siteType = 'other';

                if (domain.includes('youtube') || domain.includes('vimeo') || domain.includes('twitch')) {
                    siteType = 'streaming';
                } else if (domain.includes('amazon') || domain.includes('ebay') || domain.includes('etsy') || url.includes('/product')) {
                    siteType = 'ecommerce';
                } else if (domain.includes('medium') || domain.includes('substack') || url.includes('/article') || url.includes('/blog')) {
                    siteType = 'article';
                }

                // Extract comprehensive page data
                const pageTitle = document.title;
                const description = getMetaContent('description');
                const image = getMetaContent('image');
                const author = getMetaContent('author');
                const keywords = getMetaContent('keywords');

                // Extract headings
                const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
                    .map(h => h.textContent?.trim())
                    .filter(Boolean)
                    .slice(0, 15);

                // Extract main content
                const mainContentElement = document.querySelector('main, article, .content') || document.body;
                const mainContent = mainContentElement.textContent?.trim().split(/\s+/).slice(0, 500).join(' ') || '';

                // Site-specific enrichment
                const enrichment: any = {};

                if (siteType === 'ecommerce') {
                    const productSchema = getSchema('Product');
                    enrichment.productName = productSchema?.name || document.querySelector('h1[itemprop="name"], .product-title')?.textContent?.trim();
                    enrichment.price = productSchema?.offers?.price || document.querySelector('[itemprop="price"], .price')?.textContent?.trim();
                    enrichment.productImage = productSchema?.image || document.querySelector('.product-image img')?.getAttribute('src');
                    enrichment.brand = productSchema?.brand?.name;
                } else if (siteType === 'streaming') {
                    const videoSchema = getSchema('VideoObject');
                    enrichment.videoTitle = videoSchema?.name || document.querySelector('h1')?.textContent?.trim();
                    enrichment.channelName = document.querySelector('[itemprop="author"], .channel-name')?.textContent?.trim();
                    enrichment.videoThumbnail = videoSchema?.thumbnailUrl || image;
                    enrichment.duration = videoSchema?.duration;
                } else if (siteType === 'article') {
                    const articleSchema = getSchema('Article') || getSchema('BlogPosting');
                    enrichment.articleAuthor = articleSchema?.author?.name || author;
                    enrichment.articlePublishDate = articleSchema?.datePublished || getMetaContent('article:published_time');
                    enrichment.publisher = articleSchema?.publisher?.name;
                }

                return {
                    siteType,
                    pageTitle,
                    description,
                    image,
                    author,
                    keywords,
                    headings,
                    mainContent,
                    enrichment,
                    domain,
                };
            },
        });

        const metadata = results[0]?.result || {};
        return {
            ...metadata,
            url: tab.url!,
            favicon: tab.favIconUrl,
        };
    };

    const handleSaveSynapse = async () => {
        setCaptureState({ loading: true, success: false, error: null });

        try {
            const pageData = await extractPageMetadata();

            // Check for sensitive sites
            const sensitiveCheck = checkIfSensitiveSite(pageData.url, pageData.domain);

            const previewData: CapturePreview = {
                type: pageData.siteType === 'streaming' ? 'video' :
                    pageData.siteType === 'ecommerce' ? 'note' :
                        pageData.siteType === 'article' ? 'note' : 'bookmark',
                title: pageData.pageTitle,
                url: pageData.url,
                context: captureContext || 'Saved to Synapse',
                isSensitive: sensitiveCheck.isSensitive,
                sensitiveReason: sensitiveCheck.reason,
                metadata: {
                    thumbnailUrl: pageData.image, // Renamed to make it clear it's a URL string
                    description: pageData.description,
                    author: pageData.author || pageData.enrichment.articleAuthor || pageData.enrichment.channelName,
                    favicon: pageData.favicon,
                    domain: pageData.domain,
                    pageContent: pageData.mainContent,
                    headings: pageData.headings,
                    isSensitiveSite: sensitiveCheck.isSensitive,
                    // Include site-specific enrichment WITHOUT image fields
                    ...(pageData.enrichment.productName && { productName: pageData.enrichment.productName }),
                    ...(pageData.enrichment.price && { price: pageData.enrichment.price }),
                    ...(pageData.enrichment.brand && { brand: pageData.enrichment.brand }),
                    ...(pageData.enrichment.videoTitle && { videoTitle: pageData.enrichment.videoTitle }),
                    ...(pageData.enrichment.channelName && { channelName: pageData.enrichment.channelName }),
                    ...(pageData.enrichment.duration && { duration: pageData.enrichment.duration }),
                    ...(pageData.enrichment.articleAuthor && { articleAuthor: pageData.enrichment.articleAuthor }),
                    ...(pageData.enrichment.articlePublishDate && { articlePublishDate: pageData.enrichment.articlePublishDate }),
                    ...(pageData.enrichment.publisher && { publisher: pageData.enrichment.publisher }),
                } as any,
            };

            setPreview(previewData);
            setShowPreview(true);
            setCaptureState({ loading: false, success: false, error: null });
        } catch (error) {
            setCaptureState({
                loading: false,
                success: false,
                error: 'Failed to capture page data: ' + String(error),
            });
        }
    };

    const checkIfSensitiveSite = (url: string, domain: string): { isSensitive: boolean; reason: string } => {
        const sensitiveKeywords = [
            'bank', 'payment', 'checkout', 'cart', 'pay', 'billing',
            'credit', 'debit', 'wallet', 'paypal', 'stripe',
            'login', 'signin', 'password', 'auth', 'account',
            'medical', 'health', 'patient', 'prescription',
            'netflix', 'hulu', 'disney', 'prime', 'spotify', 'hbo'
        ];

        const lowerUrl = url.toLowerCase();
        const lowerDomain = domain.toLowerCase();

        for (const keyword of sensitiveKeywords) {
            if (lowerUrl.includes(keyword) || lowerDomain.includes(keyword)) {
                return {
                    isSensitive: true,
                    reason: `This appears to be a ${keyword}-related page`
                };
            }
        }

        return { isSensitive: false, reason: '' };
    };

    // Removed handleCrawlWebsite - now using unified handleSaveSynapse

    const handleSendToBackend = async () => {
        if (!preview) return;

        setCaptureState({ loading: true, success: false, error: null });

        try {
            // Only send one thumbnail - prioritize the most relevant one
            const metadata = preview.metadata as any;
            const thumbnail = metadata.screenshot ||
                metadata.thumbnail ||
                metadata.thumbnailUrl ||
                metadata.productImage ||
                metadata.videoThumbnail ||
                metadata.mainImage;

            const captureData = {
                type: preview.type === 'bookmark' ? 'article' : preview.type,
                text: preview.context,
                url: preview.url,
                context: {
                    pageTitle: preview.title,
                    userContext: preview.context,
                    description: metadata.description,
                    domain: metadata.domain,
                    favicon: metadata.favicon,
                    thumbnailUrl: thumbnail, // Renamed to make it clear it's a URL string
                    headings: metadata.headings,
                    pageContent: metadata.pageContent,
                    author: metadata.author,
                    // Include other metadata WITHOUT duplicate image fields
                    isSensitiveSite: metadata.isSensitiveSite,
                    // Include non-image enrichment fields
                    ...(metadata.productName && { productName: metadata.productName }),
                    ...(metadata.price && { price: metadata.price }),
                    ...(metadata.brand && { brand: metadata.brand }),
                    ...(metadata.videoTitle && { videoTitle: metadata.videoTitle }),
                    ...(metadata.channelName && { channelName: metadata.channelName }),
                    ...(metadata.duration && { duration: metadata.duration }),
                    ...(metadata.articleAuthor && { articleAuthor: metadata.articleAuthor }),
                    ...(metadata.articlePublishDate && { articlePublishDate: metadata.articlePublishDate }),
                    ...(metadata.publisher && { publisher: metadata.publisher }),
                },
            };

            console.log('[Synapse Extension] Sending capture data:', JSON.stringify(captureData, null, 2));

            const response = await chrome.runtime.sendMessage({
                type: 'capture',
                data: captureData,
            });

            if (response.success) {
                setCaptureState({ loading: false, success: true, error: null });
                setShowPreview(false);
                setCaptureContext('');
                setTimeout(() => {
                    setCaptureState({ loading: false, success: false, error: null });
                }, 2000);
            } else {
                setCaptureState({
                    loading: false,
                    success: false,
                    error: response.error || 'Failed to save',
                });
            }
        } catch (error) {
            setCaptureState({
                loading: false,
                success: false,
                error: String(error),
            });
        }

        await checkQueue();
    };

    const handleProcessQueue = async () => {
        await chrome.runtime.sendMessage({ type: 'processQueue' });
        await checkQueue();
        await checkConnection();
    };

    const openDashboard = () => {
        chrome.runtime.sendMessage({ type: 'openDashboard' });
    };

    if (authLoading) {
        return (
            <div className="flex items-center justify-center h-96 w-96">
                <Loader2 className="w-8 h-8 animate-spin text-synapse-500" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="p-6 w-96">
                <div className="text-center mb-6">
                    <Brain className="w-16 h-16 mx-auto mb-4 text-synapse-500" />
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">Synapse Capture</h1>
                    <p className="text-gray-600 text-sm">Your second brain extension</p>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                        <div className="text-sm text-yellow-800">
                            <p className="font-medium mb-1">Authentication Required</p>
                            <p className="text-yellow-700">
                                Please login to your Synapse account first.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <button
                        onClick={openDashboard}
                        className="w-full bg-synapse-500 text-white py-3 px-4 rounded-lg font-medium hover:bg-synapse-600 transition-colors flex items-center justify-center gap-2"
                    >
                        <ExternalLink className="w-4 h-4" />
                        Open Dashboard & Login
                    </button>

                    <button
                        onClick={async () => {
                            await chrome.storage.local.set({ token: 'dev-bypass-token' });
                            setIsAuthenticated(true);
                        }}
                        className="w-full bg-gray-500 text-white py-2 px-4 rounded-lg font-medium hover:bg-gray-600 transition-colors text-sm"
                    >
                        🔓 Bypass Login (Development)
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white w-96">
            {/* Preview Modal */}
            {showPreview && preview && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                        {/* Modal Header */}
                        <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Eye className="w-5 h-5 text-synapse-500" />
                                <h3 className="font-semibold text-gray-900">Preview Capture</h3>
                            </div>
                            <button
                                onClick={() => setShowPreview(false)}
                                className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-6">
                            {/* Type Badge */}
                            <div className="mb-4">
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-synapse-100 text-synapse-700 rounded-full text-sm font-medium">
                                    {preview.type === 'bookmark' && <Bookmark className="w-4 h-4" />}
                                    {preview.type === 'screenshot' && <Camera className="w-4 h-4" />}
                                    {preview.type === 'video' && <Video className="w-4 h-4" />}
                                    {preview.type === 'crawl' && <Globe className="w-4 h-4" />}
                                    {preview.type.charAt(0).toUpperCase() + preview.type.slice(1)}
                                </span>
                            </div>

                            {/* Visual Preview */}
                            {preview.metadata.screenshot && (
                                <div className="mb-4 rounded-lg overflow-hidden border border-gray-200">
                                    <img
                                        src={preview.metadata.screenshot}
                                        alt="Screenshot"
                                        className="w-full h-auto"
                                    />
                                </div>
                            )}

                            {preview.metadata.thumbnail && !preview.metadata.screenshot && (
                                <div className="mb-4 rounded-lg overflow-hidden border border-gray-200">
                                    <img
                                        src={preview.metadata.thumbnail}
                                        alt="Thumbnail"
                                        className="w-full h-auto"
                                    />
                                </div>
                            )}

                            {/* Title */}
                            <h2 className="text-xl font-bold text-gray-900 mb-2">
                                {preview.title}
                            </h2>

                            {/* URL */}
                            <div className="flex items-center gap-2 mb-4 text-sm text-gray-600">
                                {preview.metadata.favicon && (
                                    <img src={preview.metadata.favicon} alt="" className="w-4 h-4" />
                                )}
                                <span className="truncate">{preview.metadata.domain || new URL(preview.url).hostname}</span>
                            </div>

                            {/* Author/Channel */}
                            {preview.metadata.author && (
                                <p className="text-sm text-gray-600 mb-4">
                                    By {preview.metadata.author}
                                </p>
                            )}

                            {/* Description */}
                            {preview.metadata.description && (
                                <p className="text-sm text-gray-700 mb-4 line-clamp-3">
                                    {preview.metadata.description}
                                </p>
                            )}

                            {/* Context */}
                            <div className="bg-gray-50 rounded-lg p-4 mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    Your Context / Notes
                                </label>
                                <p className="text-sm text-gray-900 whitespace-pre-wrap">
                                    {preview.context}
                                </p>
                            </div>

                            {/* Sensitive Site Warning */}
                            {preview.isSensitive && (
                                <div className="bg-orange-50 border-2 border-orange-300 rounded-lg p-4 mb-4">
                                    <div className="flex items-start gap-3">
                                        <ShieldAlert className="w-5 h-5 text-orange-600 flex-shrink-0 mt-0.5" />
                                        <div className="text-sm text-orange-900">
                                            <p className="font-semibold mb-1">⚠️ Sensitive Site Detected</p>
                                            <p className="text-orange-800 mb-2">
                                                {preview.sensitiveReason}. Please verify you want to save this information.
                                            </p>
                                            <p className="text-xs text-orange-700">
                                                We don't save payment info, passwords, or DRM content. Only public information visible on the page.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Simple Data Preview */}
                            <details className="mb-4">
                                <summary className="text-sm font-medium text-gray-700 cursor-pointer hover:text-gray-900">
                                    📋 View What Will Be Saved
                                </summary>
                                <div className="mt-3 bg-gray-50 rounded-lg p-4 space-y-2 text-sm">
                                    <div className="flex">
                                        <span className="font-medium text-gray-700 w-32">Type:</span>
                                        <span className="text-gray-900">{preview.type}</span>
                                    </div>
                                    <div className="flex">
                                        <span className="font-medium text-gray-700 w-32">Title:</span>
                                        <span className="text-gray-900">{preview.title}</span>
                                    </div>
                                    <div className="flex">
                                        <span className="font-medium text-gray-700 w-32">URL:</span>
                                        <span className="text-gray-900 truncate">{preview.url}</span>
                                    </div>
                                    {preview.metadata.domain && (
                                        <div className="flex">
                                            <span className="font-medium text-gray-700 w-32">Website:</span>
                                            <span className="text-gray-900">{preview.metadata.domain}</span>
                                        </div>
                                    )}
                                    {preview.metadata.author && (
                                        <div className="flex">
                                            <span className="font-medium text-gray-700 w-32">Author:</span>
                                            <span className="text-gray-900">{preview.metadata.author}</span>
                                        </div>
                                    )}
                                    {preview.metadata.description && (
                                        <div className="flex flex-col">
                                            <span className="font-medium text-gray-700 mb-1">Description:</span>
                                            <span className="text-gray-900 text-xs">{preview.metadata.description.substring(0, 150)}...</span>
                                        </div>
                                    )}
                                    {preview.metadata.headings && preview.metadata.headings.length > 0 && (
                                        <div className="flex flex-col">
                                            <span className="font-medium text-gray-700 mb-1">Main Topics:</span>
                                            <ul className="text-gray-900 text-xs space-y-1 ml-4 list-disc">
                                                {preview.metadata.headings.slice(0, 5).map((heading, i) => (
                                                    <li key={i}>{heading}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                    {preview.metadata.pageContent && (
                                        <div className="flex flex-col">
                                            <span className="font-medium text-gray-700 mb-1">Content Preview:</span>
                                            <span className="text-gray-900 text-xs bg-white p-2 rounded border border-gray-200 max-h-32 overflow-y-auto">
                                                {preview.metadata.pageContent.substring(0, 300)}...
                                            </span>
                                        </div>
                                    )}
                                    <div className="flex">
                                        <span className="font-medium text-gray-700 w-32">Your Notes:</span>
                                        <span className="text-gray-900">{preview.context}</span>
                                    </div>
                                    <div className="flex">
                                        <span className="font-medium text-gray-700 w-32">Saved On:</span>
                                        <span className="text-gray-900">{new Date().toLocaleString()}</span>
                                    </div>
                                </div>
                            </details>

                            {/* Actions */}
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setShowPreview(false)}
                                    className="flex-1 bg-gray-100 text-gray-700 py-2.5 px-4 rounded-lg font-medium hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleSendToBackend}
                                    disabled={captureState.loading}
                                    className="flex-1 bg-synapse-500 text-white py-2.5 px-4 rounded-lg font-medium hover:bg-synapse-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                                >
                                    {captureState.loading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Sending...
                                        </>
                                    ) : (
                                        <>
                                            <Send className="w-4 h-4" />
                                            Send to Synapse
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div className="bg-gradient-to-r from-synapse-500 to-synapse-600 text-white p-4">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                        <Brain className="w-6 h-6" />
                        <h1 className="text-lg font-bold">Synapse</h1>
                    </div>
                    <div className="flex items-center gap-2">
                        <div
                            className={`w-2 h-2 rounded-full ${connectionStatus.connected ? 'bg-green-400' : 'bg-red-400'
                                }`}
                        />
                        <span className="text-xs opacity-90">
                            {connectionStatus.connected ? 'Connected' : 'Offline'}
                        </span>
                    </div>
                </div>
                <p className="text-sm opacity-90">Build the brain you've always wanted</p>
            </div>

            {/* Queue Status */}
            {connectionStatus.queueCount > 0 && (
                <div className="bg-orange-50 border-b border-orange-200 p-3">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-orange-800">
                            <AlertCircle className="w-4 h-4" />
                            <span>{connectionStatus.queueCount} items queued for sync</span>
                        </div>
                        <button
                            onClick={handleProcessQueue}
                            className="text-orange-600 hover:text-orange-700 p-1"
                        >
                            <RefreshCw className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            <div className="p-4 space-y-4">
                {/* Status Messages */}
                {captureState.success && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center gap-2 text-green-800">
                        <CheckCircle2 className="w-5 h-5" />
                        <span className="text-sm font-medium">Saved to Synapse! 🎉</span>
                    </div>
                )}

                {captureState.error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 text-red-800">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <span className="text-sm">{captureState.error}</span>
                    </div>
                )}

                {/* Context Input */}
                <div>
                    <label className="flex text-sm font-medium text-gray-700 mb-2 items-center gap-2">
                        <Edit3 className="w-4 h-4" />
                        Add Context (Optional)
                    </label>
                    <textarea
                        value={captureContext}
                        onChange={(e) => setCaptureContext(e.target.value)}
                        placeholder="Why are you saving this? Add notes, tags, or context..."
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-synapse-500 focus:border-transparent resize-none text-sm"
                        rows={3}
                    />
                </div>

                {/* Unified Save Synapse Button */}
                <div>
                    <button
                        onClick={handleSaveSynapse}
                        disabled={captureState.loading}
                        className="w-full bg-gradient-to-r from-synapse-500 to-synapse-600 text-white py-4 px-6 rounded-xl font-bold text-lg hover:from-synapse-600 hover:to-synapse-700 disabled:opacity-50 transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
                    >
                        {captureState.loading ? (
                            <>
                                <Loader2 className="w-6 h-6 animate-spin" />
                                Capturing...
                            </>
                        ) : (
                            <>
                                <Brain className="w-6 h-6" />
                                💾 Save to Synapse
                            </>
                        )}
                    </button>
                    <p className="text-xs text-gray-500 text-center mt-2">
                        Auto-detects site type • Captures full context • Smart extraction
                    </p>
                </div>

                {/* Quick Actions */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                        Quick Actions
                    </label>
                    <button
                        onClick={openDashboard}
                        className="w-full bg-white border-2 border-gray-200 text-gray-700 py-3 px-4 rounded-lg font-medium hover:border-gray-400 hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                    >
                        <ExternalLink className="w-5 h-5 text-gray-500" />
                        <span>Open Dashboard</span>
                    </button>
                </div>

                {/* Info */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <p className="text-xs text-blue-800 leading-relaxed">
                        💡 <strong>Pro Tips:</strong><br />
                        • <strong>One click</strong> captures everything - auto-detects site type!<br />
                        • <strong>Right-click text</strong> → Text becomes main focus + full context<br />
                        • <strong>Right-click image</strong> → Image becomes main + full context<br />
                        • <strong>Right-click page</strong> → Full page capture with all metadata<br />
                        • Add notes to make search more powerful 🔍
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Popup;
