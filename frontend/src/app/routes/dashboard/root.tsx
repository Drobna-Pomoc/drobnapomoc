import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { Outlet } from 'react-router-dom';
import { MainErrorFallback } from '@/components/errors/main';
import { DashboardLayout } from '@/components/layouts';
import { Spinner } from '@/components/ui/spinner';

export function DashboardErrorBoundary() {
	return <MainErrorFallback />;
}

export function DashboardRoot() {
	return (
		<DashboardLayout>
			<ErrorBoundary FallbackComponent={MainErrorFallback}>
				<Suspense fallback={<Spinner />}>
					<Outlet />
				</Suspense>
			</ErrorBoundary>
		</DashboardLayout>
	);
}
