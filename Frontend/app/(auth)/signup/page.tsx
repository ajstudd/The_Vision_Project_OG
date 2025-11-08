'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { setAuthToken } from '@/lib/api';

export default function SignupPage() {
    const router = useRouter();

    useEffect(() => {
        // Auto-bypass: set token and redirect to dashboard
        setAuthToken('dev-bypass-token');
        router.push('/dashboard');
    }, [router]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900">
            <div className="text-center">
                <p className="text-gray-600 dark:text-gray-400">Redirecting to dashboard...</p>
            </div>
        </div>
    );
}
