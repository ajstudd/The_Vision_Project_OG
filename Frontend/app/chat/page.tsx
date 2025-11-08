'use client';

import { useState, useRef, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { askQuestion } from '@/lib/api';
import { Sidebar } from '@/components/sidebar';
import { SynapseType, AskResponse } from '@/lib/types';
import { Send, Loader2, Brain, User, ExternalLink, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import { formatRelativeTime } from '@/lib/utils';

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    sources?: AskResponse['sources'];
    timestamp: Date;
}

export default function ChatPage() {
    const [selectedType, setSelectedType] = useState<SynapseType | null>(null);
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'assistant',
            content: "Hello! I'm your AI assistant powered by your Synapse knowledge base. Ask me anything about your saved content, and I'll provide answers with source citations.",
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const askMutation = useMutation({
        mutationFn: (question: string) => askQuestion({ question }),
        onSuccess: (data) => {
            const assistantMessage: Message = {
                id: Date.now().toString(),
                role: 'assistant',
                content: data.answer,
                sources: data.sources,
                timestamp: new Date(),
            };
            setMessages((prev) => [...prev, assistantMessage]);
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || askMutation.isPending) return;

        // Add user message
        const userMessage: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: input,
            timestamp: new Date(),
        };
        setMessages((prev) => [...prev, userMessage]);

        // Send to API
        askMutation.mutate(input);
        setInput('');
    };

    // Auto-scroll to bottom
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
            {/* Sidebar */}
            <Sidebar selectedType={selectedType} onTypeSelect={setSelectedType} />

            {/* Main Content */}
            <main className="flex-1 flex flex-col">
                {/* Header */}
                <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 py-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                            <Sparkles className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                                AI Chat Assistant
                            </h1>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                Powered by your knowledge base
                            </p>
                        </div>
                    </div>
                </header>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-8 py-6">
                    <div className="max-w-4xl mx-auto space-y-6">
                        <AnimatePresence mode="popLayout">
                            {messages.map((message) => (
                                <motion.div
                                    key={message.id}
                                    initial={{ opacity: 0, y: 20 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0 }}
                                    className={`flex gap-4 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                >
                                    {message.role === 'assistant' && (
                                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center flex-shrink-0">
                                            <Brain className="w-4 h-4 text-white" />
                                        </div>
                                    )}

                                    <div
                                        className={`max-w-2xl rounded-2xl px-4 py-3 ${message.role === 'user'
                                                ? 'bg-primary text-white'
                                                : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
                                            }`}
                                    >
                                        {/* Message Content */}
                                        <div
                                            className={`prose prose-sm max-w-none ${message.role === 'user'
                                                    ? 'text-white prose-invert'
                                                    : 'text-gray-900 dark:text-white dark:prose-invert'
                                                }`}
                                        >
                                            <ReactMarkdown>{message.content}</ReactMarkdown>
                                        </div>

                                        {/* Sources */}
                                        {message.sources && message.sources.length > 0 && (
                                            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">
                                                    Sources:
                                                </p>
                                                <div className="space-y-2">
                                                    {message.sources.map((source, i) => (
                                                        <div
                                                            key={i}
                                                            className="flex items-start gap-2 text-xs text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-primary transition-colors cursor-pointer group"
                                                            onClick={() => window.open(`/synapse/${source._id}`, '_blank')}
                                                        >
                                                            <span className="font-medium">{i + 1}.</span>
                                                            <div className="flex-1">
                                                                <p className="font-medium text-gray-900 dark:text-white group-hover:text-primary">
                                                                    {source.title}
                                                                </p>
                                                                <p className="line-clamp-1">{source.snippet}</p>
                                                            </div>
                                                            <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Timestamp */}
                                        <p
                                            className={`text-xs mt-2 ${message.role === 'user' ? 'text-white/70' : 'text-gray-500'
                                                }`}
                                        >
                                            {formatRelativeTime(message.timestamp)}
                                        </p>
                                    </div>

                                    {message.role === 'user' && (
                                        <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center flex-shrink-0">
                                            <User className="w-4 h-4 text-gray-600 dark:text-gray-300" />
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {/* Loading Indicator */}
                        {askMutation.isPending && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="flex gap-4"
                            >
                                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                                    <Brain className="w-4 h-4 text-white" />
                                </div>
                                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl px-4 py-3">
                                    <Loader2 className="w-5 h-5 animate-spin text-primary" />
                                </div>
                            </motion.div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>
                </div>

                {/* Input */}
                <div className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 px-8 py-4">
                    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
                        <div className="relative">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask anything about your saved content..."
                                disabled={askMutation.isPending}
                                className="w-full pl-4 pr-12 py-3 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50"
                            />
                            <button
                                type="submit"
                                disabled={!input.trim() || askMutation.isPending}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 text-center">
                            AI responses are generated from your saved synapses
                        </p>
                    </form>
                </div>
            </main>
        </div>
    );
}
