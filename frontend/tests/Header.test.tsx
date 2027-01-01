import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router-dom';
import { describe, it, expect } from 'vitest';
import { DashboardLayout, MinimalLayout, PublicLayout } from '@/components/layouts';
import { renderWithProviders } from '@/testing/test-utils';

describe('App Layouts (PublicLayout, DashboardLayout, MinimalLayout)', () => {
	it('renders topbar and navbar in PublicLayout', () => {
		renderWithProviders(
			<Routes>
				<Route element={<PublicLayout />}>
					<Route path="/" element={<div>Treść publiczna</div>} />
				</Route>
			</Routes>,
			{ initialEntries: ['/'], user: null }
		);

		expect(screen.getByRole('banner')).toBeInTheDocument();
		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.getByRole('link', { name: 'Jak to działa' })).toBeInTheDocument();
		expect(screen.getByText('Treść publiczna')).toBeInTheDocument();
	});

	it('hides navbar in DashboardLayout', () => {
		renderWithProviders(
			<DashboardLayout>
				<div>Panel</div>
			</DashboardLayout>,
			{
				initialEntries: ['/dashboard/client/active'],
				user: {
					id: 1,
					email: 'anna@example.com',
					firstName: 'Anna',
					lastName: 'Kowalska',
					phone: '+48123456789',
					roles: ['CLIENT'],
				},
			}
		);

		expect(screen.getAllByRole('banner')[0]).toBeInTheDocument();
		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: 'Jak to działa' })).not.toBeInTheDocument();
		expect(screen.getByText('Panel')).toBeInTheDocument();
	});

	it('hides navbar and auth buttons in MinimalLayout for public SMS links', () => {
		renderWithProviders(
			<Routes>
				<Route element={<MinimalLayout />}>
					<Route path="/l/:token" element={<div>Widok linku</div>} />
				</Route>
			</Routes>,
			{ initialEntries: ['/l/abc123'], user: null }
		);

		expect(screen.getByRole('banner')).toBeInTheDocument();
		expect(screen.getByText(/22 112 17 17/)).toBeInTheDocument();
		expect(screen.queryByRole('link', { name: 'Jak to działa' })).not.toBeInTheDocument();
		expect(screen.queryByRole('link', { name: /zaloguj się/i })).not.toBeInTheDocument();
		expect(screen.getByText('Widok linku')).toBeInTheDocument();
	});
});
