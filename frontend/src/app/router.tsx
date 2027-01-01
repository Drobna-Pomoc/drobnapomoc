import { useMemo } from 'react';
import type { ComponentType } from 'react';
import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router-dom';
import { MinimalLayout, PublicLayout } from '@/components/layouts';
import { paths } from '@/config/paths';
import { ProtectedRoute } from '@/lib/auth';
import { DashboardErrorBoundary, DashboardRoot } from './routes/dashboard/root';

function lazyRoute(loader: () => Promise<{ default: ComponentType }>) {
	return async () => {
		const mod = await loader();
		return { Component: mod.default };
	};
}

export function buildAppRoutes(): RouteObject[] {
	return [
		{
			element: <PublicLayout />,
			children: [
				{
					path: paths.home.path,
					lazy: lazyRoute(() => import('./routes/home')),
				},
				{
					path: paths.info.path,
					lazy: lazyRoute(() => import('./routes/info')),
				},
				{
					path: paths.auth.login.path,
					lazy: lazyRoute(() => import('./routes/auth/login')),
				},
				{
					path: paths.auth.register.path,
					lazy: lazyRoute(() => import('./routes/auth/register')),
				},
				{
					path: '*',
					lazy: lazyRoute(() => import('./routes/not-found')),
				},
			],
		},
		{
			element: <MinimalLayout />,
			children: [
				{
					path: paths.accessLink.path,
					lazy: lazyRoute(() => import('./routes/access-link')),
				},
			],
		},
		{
			path: paths.app.root.path,
			element: (
				<ProtectedRoute>
					<DashboardRoot />
				</ProtectedRoute>
			),
			ErrorBoundary: DashboardErrorBoundary,
			children: [
				{
					index: true,
					lazy: lazyRoute(() => import('./routes/dashboard/index')),
				},
				{
					path: paths.app.settings.path,
					lazy: lazyRoute(() => import('./routes/dashboard/settings')),
				},
				{
					path: paths.app.requestDetails.path,
					lazy: lazyRoute(() => import('./routes/dashboard/client/request-details')),
				},
				{
					path: paths.app.client.active.path,
					lazy: lazyRoute(() => import('./routes/dashboard/client/active')),
				},
				{
					path: paths.app.client.history.path,
					lazy: lazyRoute(() => import('./routes/dashboard/client/history')),
				},
				{
					path: paths.app.client.new.path,
					lazy: lazyRoute(() => import('./routes/dashboard/client/new')),
				},
				{
					path: paths.app.client.clients.path,
					lazy: lazyRoute(() => import('./routes/dashboard/client/clients')),
				},
				{
					path: paths.app.client.caregivers.path,
					lazy: lazyRoute(() => import('./routes/dashboard/client/caregivers')),
				},
				{
					path: paths.app.contractor.requests.path,
					lazy: lazyRoute(() => import('./routes/dashboard/contractor/requests')),
				},
				{
					path: paths.app.contractor.offers.path,
					lazy: lazyRoute(() => import('./routes/dashboard/contractor/offers')),
				},
				{
					path: paths.app.contractor.assignments.path,
					lazy: lazyRoute(() => import('./routes/dashboard/contractor/assignments')),
				},
				{
					path: paths.app.contractor.history.path,
					lazy: lazyRoute(() => import('./routes/dashboard/contractor/history')),
				},
				{
					path: paths.app.contractor.profile.path,
					lazy: lazyRoute(() => import('./routes/dashboard/contractor/profile')),
				},
				{
					path: paths.app.consultant.overview.path,
					lazy: lazyRoute(() => import('./routes/dashboard/consultant/overview')),
				},
				{
					path: paths.app.consultant.requests.path,
					lazy: lazyRoute(() => import('./routes/dashboard/consultant/requests')),
				},
				{
					path: paths.app.consultant.newRequest.path,
					lazy: lazyRoute(() => import('./routes/dashboard/consultant/new-request')),
				},
				{
					path: paths.app.consultant.offers.path,
					lazy: lazyRoute(() => import('./routes/dashboard/consultant/offers')),
				},
				{
					path: paths.app.consultant.assignments.path,
					lazy: lazyRoute(() => import('./routes/dashboard/consultant/assignments')),
				},
				{
					path: paths.app.consultant.complaints.path,
					lazy: lazyRoute(() => import('./routes/dashboard/consultant/complaints')),
				},
				{
					path: paths.app.consultant.contractors.path,
					lazy: lazyRoute(() => import('./routes/dashboard/consultant/contractors')),
				},
				{
					path: paths.app.consultant.consents.path,
					lazy: lazyRoute(() => import('./routes/dashboard/consultant/consents')),
				},
				{
					path: paths.app.admin.requests.path,
					lazy: lazyRoute(() => import('./routes/dashboard/admin/requests')),
				},
				{
					path: paths.app.admin.offers.path,
					lazy: lazyRoute(() => import('./routes/dashboard/admin/offers')),
				},
				{
					path: paths.app.admin.assignments.path,
					lazy: lazyRoute(() => import('./routes/dashboard/admin/assignments')),
				},
				{
					path: paths.app.admin.contractors.path,
					lazy: lazyRoute(() => import('./routes/dashboard/admin/contractors')),
				},
				{
					path: paths.app.admin.complaints.path,
					lazy: lazyRoute(() => import('./routes/dashboard/admin/complaints')),
				},
			],
		},
	];
}

export function createAppRouter() {
	return createBrowserRouter(buildAppRoutes());
}

export function AppRouter() {
	const router = useMemo(() => createAppRouter(), []);

	return <RouterProvider router={router} />;
}
