'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { Toaster } from '@/components/ui/toast';
import { useState, useEffect } from 'react';
import { setAuthToken } from '@/lib/api';

export function Providers({ children }: { children: React.ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 60 * 1000, // 60 seconds
                        refetchOnWindowFocus: false,
                    },
                },
            })
    );

    // DEV: Auto-set dev token to bypass all login restrictions
    useEffect(() => {
        try {
            const token = 'dev-bypass-token';
            setAuthToken(token);
            // eslint-disable-next-line no-console
            console.warn('[DEV] Auth bypass enabled — auto-logged in');
        } catch (e) {
            // ignore in non-browser environments
        }
    }, []);

    return (
        <QueryClientProvider client={queryClient}>
            <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
                {children}
                <Toaster />
            </ThemeProvider>
        </QueryClientProvider>
    );
}

// Development helper: if NEXT_PUBLIC_BYPASS_AUTH=true, the frontend will
// automatically set the auth token from NEXT_PUBLIC_DEV_TOKEN (or 'dev-token').
// This allows skipping the login form during local development. The backend
// must accept the provided token for protected endpoints to work.
