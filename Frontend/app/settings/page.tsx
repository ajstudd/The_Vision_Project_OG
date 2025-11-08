'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getCurrentUser } from '@/lib/api';
import { Sidebar } from '@/components/sidebar';
import { SynapseType } from '@/lib/types';
import { User, Moon, Sun, Bell, Lock, Trash2, Download, LogOut } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
    const router = useRouter();
    const { theme, setTheme } = useTheme();
    const queryClient = useQueryClient();
    const [selectedType, setSelectedType] = useState<SynapseType | null>(null);
    const [mounted, setMounted] = useState(false);

    const { data: user, isLoading } = useQuery({
        queryKey: ['user'],
        queryFn: getCurrentUser,
    });

    const handleLogout = () => {
        localStorage.removeItem('token');
        router.push('/login');
    };

    useState(() => {
        setMounted(true);
    });

    if (isLoading) {
        return <div>Loading...</div>;
    }

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
            {/* Sidebar */}
            <Sidebar selectedType={selectedType} onTypeSelect={setSelectedType} />

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                {/* Header */}
                <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 py-6">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Manage your account and preferences
                    </p>
                </header>

                <div className="p-8 max-w-4xl">
                    {/* Account Section */}
                    <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                                <User className="w-6 h-6 text-primary" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Account</h2>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Your personal information
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Name
                                </label>
                                <input
                                    type="text"
                                    value={user?.name || ''}
                                    disabled
                                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Email
                                </label>
                                <input
                                    type="email"
                                    value={user?.email || ''}
                                    disabled
                                    className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white"
                                />
                            </div>
                        </div>
                    </section>

                    {/* Appearance Section */}
                    <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                                {mounted && theme === 'dark' ? (
                                    <Moon className="w-6 h-6 text-purple-600" />
                                ) : (
                                    <Sun className="w-6 h-6 text-purple-600" />
                                )}
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Appearance</h2>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Customize how Synapse looks
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium text-gray-900 dark:text-white">Theme</p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Choose your preferred theme
                                    </p>
                                </div>
                                {mounted && (
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => setTheme('light')}
                                            className={`px-4 py-2 rounded-lg transition-colors ${theme === 'light'
                                                    ? 'bg-primary text-white'
                                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                                }`}
                                        >
                                            <Sun className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => setTheme('dark')}
                                            className={`px-4 py-2 rounded-lg transition-colors ${theme === 'dark'
                                                    ? 'bg-primary text-white'
                                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                                }`}
                                        >
                                            <Moon className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => setTheme('system')}
                                            className={`px-4 py-2 rounded-lg transition-colors ${theme === 'system'
                                                    ? 'bg-primary text-white'
                                                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300'
                                                }`}
                                        >
                                            Auto
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </section>

                    {/* Notifications Section */}
                    <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                                <Bell className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Notifications</h2>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Manage your notification preferences
                                </p>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="font-medium text-gray-900 dark:text-white">Browser Notifications</p>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                        Get notified about important updates
                                    </p>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" className="sr-only peer" />
                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-primary rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary"></div>
                                </label>
                            </div>
                        </div>
                    </section>

                    {/* Data & Privacy Section */}
                    <section className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                                <Lock className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Data & Privacy</h2>
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Manage your data
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <button className="w-full flex items-center justify-between px-4 py-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-left">
                                <div className="flex items-center gap-3">
                                    <Download className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                                    <div>
                                        <p className="font-medium text-gray-900 dark:text-white">Export Data</p>
                                        <p className="text-sm text-gray-600 dark:text-gray-400">
                                            Download all your synapses
                                        </p>
                                    </div>
                                </div>
                            </button>

                            <button className="w-full flex items-center justify-between px-4 py-3 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-left text-red-600">
                                <div className="flex items-center gap-3">
                                    <Trash2 className="w-5 h-5" />
                                    <div>
                                        <p className="font-medium">Delete Account</p>
                                        <p className="text-sm">Permanently delete your account and data</p>
                                    </div>
                                </div>
                            </button>
                        </div>
                    </section>

                    {/* Logout Section */}
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-3 px-6 py-3 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-xl transition-colors"
                    >
                        <LogOut className="w-5 h-5" />
                        <span className="font-medium">Logout</span>
                    </button>
                </div>
            </main>
        </div>
    );
}
