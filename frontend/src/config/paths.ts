function buildQueryString(params?: Record<string, string | number | undefined | null>): string {
	if (!params) {
		return '';
	}
	const search = new URLSearchParams();
	for (const [key, value] of Object.entries(params)) {
		if (value !== undefined && value !== null && value !== '') {
			search.set(key, String(value));
		}
	}
	const query = search.toString();
	return query ? `?${query}` : '';
}

export function isSafeRedirectPath(value: string | null | undefined): value is string {
	return Boolean(value && value.startsWith('/') && !value.startsWith('//'));
}

export interface OperatorFocusQuery {
	status?: string;
	id?: number | string;
}

export const paths = {
	home: {
		path: '/',
		getHref: () => '/',
	},

	info: {
		path: '/info/:slug',
		getHref: (slug: string) => `/info/${encodeURIComponent(slug)}`,
	},

	accessLink: {
		path: '/l/:token',
		getHref: (token: string) => `/l/${encodeURIComponent(token)}`,
	},

	auth: {
		login: {
			path: '/login',
			getHref: (redirectTo?: string | null) =>
				`/login${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ''}`,
		},
		register: {
			path: '/register',
			getHref: (redirectTo?: string | null) =>
				`/register${redirectTo ? `?redirectTo=${encodeURIComponent(redirectTo)}` : ''}`,
		},
	},

	app: {
		root: {
			path: '/dashboard',
			getHref: () => '/dashboard',
		},
		settings: {
			path: 'settings',
			getHref: () => '/dashboard/settings',
		},
		requestDetails: {
			path: 'requests/:requestId',
			getHref: (requestId: number | string) =>
				`/dashboard/requests/${encodeURIComponent(String(requestId))}`,
		},
		client: {
			active: {
				path: 'client/active',
				getHref: () => '/dashboard/client/active',
			},
			history: {
				path: 'client/history',
				getHref: () => '/dashboard/client/history',
			},
			new: {
				path: 'client/new',
				getHref: (query?: { clientId?: number | string }) =>
					`/dashboard/client/new${buildQueryString(query ? { ...query } : undefined)}`,
			},
			clients: {
				path: 'client/clients',
				getHref: () => '/dashboard/client/clients',
			},
			caregivers: {
				path: 'client/caregivers',
				getHref: () => '/dashboard/client/caregivers',
			},
		},
		contractor: {
			requests: {
				path: 'contractor/requests',
				getHref: () => '/dashboard/contractor/requests',
			},
			offers: {
				path: 'contractor/offers',
				getHref: () => '/dashboard/contractor/offers',
			},
			assignments: {
				path: 'contractor/assignments',
				getHref: () => '/dashboard/contractor/assignments',
			},
			history: {
				path: 'contractor/history',
				getHref: () => '/dashboard/contractor/history',
			},
			profile: {
				path: 'contractor/profile',
				getHref: () => '/dashboard/contractor/profile',
			},
		},
		consultant: {
			overview: {
				path: 'consultant/overview',
				getHref: () => '/dashboard/consultant/overview',
			},
			requests: {
				path: 'consultant/requests',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/consultant/requests${buildQueryString(query ? { ...query } : undefined)}`,
			},
			newRequest: {
				path: 'consultant/new-request',
				getHref: () => '/dashboard/consultant/new-request',
			},
			offers: {
				path: 'consultant/offers',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/consultant/offers${buildQueryString(query ? { ...query } : undefined)}`,
			},
			assignments: {
				path: 'consultant/assignments',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/consultant/assignments${buildQueryString(query ? { ...query } : undefined)}`,
			},
			complaints: {
				path: 'consultant/complaints',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/consultant/complaints${buildQueryString(query ? { ...query } : undefined)}`,
			},
			contractors: {
				path: 'consultant/contractors',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/consultant/contractors${buildQueryString(query ? { ...query } : undefined)}`,
			},
			consents: {
				path: 'consultant/consents',
				getHref: (query?: { clientId?: number | string }) =>
					`/dashboard/consultant/consents${buildQueryString(query ? { ...query } : undefined)}`,
			},
		},
		admin: {
			requests: {
				path: 'admin/requests',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/admin/requests${buildQueryString(query ? { ...query } : undefined)}`,
			},
			offers: {
				path: 'admin/offers',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/admin/offers${buildQueryString(query ? { ...query } : undefined)}`,
			},
			assignments: {
				path: 'admin/assignments',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/admin/assignments${buildQueryString(query ? { ...query } : undefined)}`,
			},
			contractors: {
				path: 'admin/contractors',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/admin/contractors${buildQueryString(query ? { ...query } : undefined)}`,
			},
			complaints: {
				path: 'admin/complaints',
				getHref: (query?: OperatorFocusQuery) =>
					`/dashboard/admin/complaints${buildQueryString(query ? { ...query } : undefined)}`,
			},
		},
	},
} as const;
