import { Suspense, useState } from 'react';
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { ErrorBoundary } from 'react-error-boundary';
import { MainErrorFallback } from '@/components/errors/main';
import { Notifications } from '@/components/ui/notifications';
import { Spinner } from '@/components/ui/spinner';
import { env } from '@/config/env';
import { queryConfig } from '@/lib/react-query';

interface AppProviderProps {
	children: ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
	const [queryClient] = useState(
		() =>
			new QueryClient({
				defaultOptions: queryConfig,
			})
	);

	return (
		<Suspense fallback={<Spinner />}>
			<ErrorBoundary FallbackComponent={MainErrorFallback}>
				<QueryClientProvider client={queryClient}>
					{env.IS_DEV && <ReactQueryDevtools />}
					<Notifications />
					{children}
				</QueryClientProvider>
			</ErrorBoundary>
		</Suspense>
	);
}
