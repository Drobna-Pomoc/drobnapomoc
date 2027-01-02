import type { ReactElement, ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderOptions } from '@testing-library/react';
import { MemoryRouter, type MemoryRouterProps } from 'react-router-dom';
import type { CurrentUser } from '@/api/generated/model';
import { Notifications } from '@/components/ui/notifications';
import { userQueryKey } from '@/lib/auth';

export function createTestQueryClient(options?: { user?: CurrentUser | null }) {
	const queryClient = new QueryClient({
		defaultOptions: {
			queries: {
				retry: false,
				gcTime: 0,
			},
			mutations: {
				retry: false,
			},
		},
	});

	if (options && 'user' in options) {
		queryClient.setQueryDefaults(userQueryKey, {
			gcTime: Infinity,
			staleTime: Infinity,
		});
		queryClient.setQueryData(userQueryKey, options.user ?? null);
	}

	return queryClient;
}

export interface RenderWithProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
	queryClient?: QueryClient;
	user?: CurrentUser | null;
	routerProps?: MemoryRouterProps;
	initialEntries?: string[];
	withNotifications?: boolean;
}

export function renderWithProviders(
	ui: ReactElement,
	{
		queryClient,
		user,
		routerProps,
		initialEntries,
		withNotifications = false,
		...renderOptions
	}: RenderWithProvidersOptions = {}
) {
	const client =
		queryClient ??
		createTestQueryClient(user !== undefined ? { user } : undefined);

	const mergedRouterProps: MemoryRouterProps = {
		...routerProps,
		...(initialEntries ? { initialEntries } : {}),
	};

	function Wrapper({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={client}>
				<MemoryRouter {...mergedRouterProps}>
					{withNotifications && <Notifications />}
					{children}
				</MemoryRouter>
			</QueryClientProvider>
		);
	}

	return {
		queryClient: client,
		...render(ui, { wrapper: Wrapper, ...renderOptions }),
	};
}
