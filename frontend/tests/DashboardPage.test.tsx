import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DashboardPage from '../src/pages/DashboardPage';
import * as useAuth from '../src/hooks/useAuth';
import type { AccountRole, CurrentUser } from '../src/api/generated/model';
import type { AdminSubView } from '../src/components/panels/AdminPanel';
import type { ClientSubView } from '../src/components/panels/ClientPanel';
import type { ConsultantSubView } from '../src/components/panels/ConsultantPanel';
import type { ContractorSubView } from '../src/components/panels/ContractorPanel';

vi.mock('../src/components/panels/AccountSettingsPanel', () => ({
	default: () => (
		<div data-testid="account-settings-panel-mock">
			<h2>Ustawienia konta</h2>
		</div>
	),
}));

vi.mock('../src/components/panels/ClientPanel', () => ({
	default: ({
		activeView,
		onViewChange,
		requestIdParam,
		onBackFromRequestDetails,
	}: {
		activeView: ClientSubView;
		onViewChange: (view: ClientSubView) => void;
		requestIdParam?: string;
		onBackFromRequestDetails?: (targetView?: ClientSubView) => void;
	}) =>
		requestIdParam ? (
			<div data-testid="service-request-details-mock" data-request-id={requestIdParam}>
				<button type="button" onClick={() => onBackFromRequestDetails?.('history')}>
					Wróć do historii
				</button>
			</div>
		) : (
			<div data-testid="client-panel-mock" data-active-view={activeView}>
				<button type="button" onClick={() => onViewChange('new')}>
					Przejdź do formularza
				</button>
			</div>
		),
}));

vi.mock('../src/components/panels/ContractorPanel', () => ({
	default: ({
		hasContractorRole,
		activeView,
		onViewChange,
		onNavigateToAdminContractors,
	}: {
		hasContractorRole: boolean;
		activeView?: ContractorSubView;
		onViewChange?: (view: ContractorSubView) => void;
		onNavigateToAdminContractors?: () => void;
	}) => (
		<div
			data-testid="contractor-panel-mock"
			data-has-role={String(hasContractorRole)}
			data-active-view={activeView ?? ''}
		>
			<h2>Panel wykonawcy</h2>
			{!hasContractorRole && (
				<p>Twoje konto nie posiada jeszcze roli wykonawcy.</p>
			)}
			<button type="button" onClick={() => onViewChange?.('offers')}>
				Przejdź do ofert wykonawcy
			</button>
			{onNavigateToAdminContractors && (
				<button type="button" onClick={onNavigateToAdminContractors}>
					Przejdź do weryfikacji wykonawców
				</button>
			)}
		</div>
	),
}));

vi.mock('../src/components/panels/ConsultantPanel', () => ({
	default: ({
		activeView,
		onViewChange,
	}: {
		activeView?: ConsultantSubView;
		onViewChange?: (view: ConsultantSubView) => void;
	}) => (
		<div data-testid="consultant-panel-mock" data-active-view={activeView ?? ''}>
			<h2>Panel konsultanta</h2>
			<button type="button" onClick={() => onViewChange?.('consents')}>
				Przejdź do zgód konsultanta
			</button>
		</div>
	),
}));

vi.mock('../src/components/panels/AdminPanel', () => ({
	ADMIN_SUBVIEWS: [
		{ id: 'servicerequests', label: 'Zgłoszenia' },
		{ id: 'offers', label: 'Oferty' },
		{ id: 'assignments', label: 'Realizacje' },
		{ id: 'contractors', label: 'Wykonawcy' },
		{ id: 'complaints', label: 'Reklamacje' },
	],
	default: ({
		activeView,
		onViewChange,
		roleLabel = 'Panel administratora',
	}: {
		activeView?: AdminSubView;
		onViewChange?: (view: AdminSubView) => void;
		roleLabel?: string;
	}) => (
		<div data-testid="admin-panel-mock" data-active-view={activeView ?? ''}>
			<h2>{roleLabel}</h2>
			<button type="button" onClick={() => onViewChange?.('contractors')}>
				Przejdź do wykonawców
			</button>
		</div>
	),
}));

describe('DashboardPage', () => {
	const createUser = (roles: AccountRole[]): CurrentUser => ({
		id: 1,
		email: 'user@drobnapomoc.dev',
		firstName: 'Anna',
		lastName: 'Klient',
		phone: '+48600000001',
		roles,
	});

	const renderDashboard = (initialEntry = '/dashboard') =>
		render(
			<MemoryRouter initialEntries={[initialEntry]}>
				<Routes>
					<Route path="/" element={<div>Strona główna</div>} />
					<Route path="/dashboard/*" element={<DashboardPage />} />
					<Route path="/login" element={<div>Strona logowania</div>} />
				</Routes>
			</MemoryRouter>
		);

	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('shows loading indicator while session is being checked', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: true,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByText('Ładowanie...')).toBeInTheDocument();
	});

	it('redirects unauthenticated user to /login', () => {
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: null,
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByText('Strona logowania')).toBeInTheDocument();
	});

	it('shows Zleceniodawca tab with submenu and switches to contractor panel for CLIENT role', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CLIENT']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByText('Witaj, Anna!')).toBeInTheDocument();
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-expanded',
			'true'
		);
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'active'
		);
		expect(screen.getByRole('button', { name: 'Aktualne zlecenia' })).toHaveAttribute(
			'aria-current',
			'page'
		);
		expect(screen.queryByRole('button', { name: 'Moi podopieczni' })).not.toBeInTheDocument();
		expect(screen.getByRole('button', { name: 'Moi opiekunowie' })).toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: 'Konsultant' })).not.toBeInTheDocument();
		expect(screen.queryByRole('tab', { name: 'Administrator' })).not.toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Historia zleceń' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'history'
		);

		await user.click(screen.getByRole('button', { name: 'Nowe zlecenie' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute('data-active-view', 'new');

		await user.click(screen.getByRole('button', { name: 'Moi opiekunowie' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'caregivers'
		);

		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-expanded',
			'false'
		);
		expect(screen.queryByRole('button', { name: 'Aktualne zlecenia' })).not.toBeInTheDocument();
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();
		expect(
			screen.getByText(/Twoje konto nie posiada jeszcze roli wykonawcy/i)
		).toBeInTheDocument();
	});

	it('shows Zleceniodawca tab and ClientPanel for CAREGIVER role', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CAREGIVER']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByRole('tab', { name: 'Zleceniodawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'active'
		);

		await user.click(screen.getByRole('button', { name: 'Moi podopieczni' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'clients'
		);

		await user.click(screen.getByRole('button', { name: 'Moi opiekunowie' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'caregivers'
		);

		await user.click(screen.getByRole('button', { name: 'Przejdź do formularza' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute('data-active-view', 'new');
	});

	it('shows contractor panel with sidebar submenu when user has CONTRACTOR role', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CONTRACTOR']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.queryByRole('tab', { name: 'Zleceniodawca' })).not.toBeInTheDocument();
		expect(screen.getByRole('tab', { name: 'Wykonawca' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();
		expect(screen.getByTestId('contractor-panel-mock')).toHaveAttribute(
			'data-active-view',
			'servicerequests'
		);

		await user.click(screen.getByRole('button', { name: 'Moje oferty' }));
		expect(screen.getByTestId('contractor-panel-mock')).toHaveAttribute(
			'data-active-view',
			'offers'
		);

		await user.click(screen.getByRole('button', { name: 'Moje realizacje' }));
		expect(screen.getByTestId('contractor-panel-mock')).toHaveAttribute(
			'data-active-view',
			'assignments'
		);

		await user.click(screen.getByRole('button', { name: 'Historia realizacji' }));
		expect(screen.getByTestId('contractor-panel-mock')).toHaveAttribute(
			'data-active-view',
			'history'
		);

		await user.click(screen.getByRole('button', { name: 'Profil wykonawcy' }));
		expect(screen.getByTestId('contractor-panel-mock')).toHaveAttribute(
			'data-active-view',
			'profile'
		);
	});

	it('shows all role tabs with admin/consultant submenus, settings view, and logs out', async () => {
		const user = userEvent.setup();
		const mockLogout = vi.fn().mockResolvedValueOnce(undefined);
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CLIENT', 'CONTRACTOR', 'CONSULTANT', 'ADMIN']),
			isLoading: false,
			login: vi.fn(),
			logout: mockLogout,
			register: vi.fn(),
		});

		renderDashboard();

		await user.click(screen.getByRole('tab', { name: 'Konsultant' }));
		expect(screen.getByTestId('consultant-panel-mock')).toHaveAttribute(
			'data-active-view',
			'overview'
		);
		expect(screen.getByRole('heading', { name: 'Panel konsultanta' })).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Zgody RODO' }));
		expect(screen.getByTestId('consultant-panel-mock')).toHaveAttribute(
			'data-active-view',
			'consents'
		);

		await user.click(screen.getByRole('tab', { name: 'Administrator' }));
		expect(screen.getByRole('heading', { name: 'Panel administratora' })).toBeInTheDocument();
		expect(screen.getByTestId('admin-panel-mock')).toHaveAttribute(
			'data-active-view',
			'servicerequests'
		);

		await user.click(screen.getByRole('button', { name: 'Wykonawcy' }));
		expect(screen.getByTestId('admin-panel-mock')).toHaveAttribute(
			'data-active-view',
			'contractors'
		);

		await user.click(screen.getByRole('button', { name: 'Reklamacje' }));
		expect(screen.getByTestId('admin-panel-mock')).toHaveAttribute(
			'data-active-view',
			'complaints'
		);

		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Przejdź do weryfikacji wykonawców' }));
		expect(screen.getByTestId('admin-panel-mock')).toHaveAttribute(
			'data-active-view',
			'contractors'
		);

		await user.click(screen.getByRole('button', { name: 'Ustawienia konta' }));
		expect(screen.getByRole('heading', { name: 'Ustawienia konta' })).toBeInTheDocument();

		await user.click(screen.getByRole('button', { name: 'Wyloguj się' }));
		expect(mockLogout).toHaveBeenCalledTimes(1);
		expect(screen.getByText('Strona główna')).toBeInTheDocument();
	});

	it('routes consultant-only user from contractor panel to consultant contractors subview', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CONSULTANT']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		renderDashboard();

		expect(screen.getByTestId('consultant-panel-mock')).toHaveAttribute(
			'data-active-view',
			'overview'
		);

		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		await user.click(screen.getByRole('button', { name: 'Przejdź do weryfikacji wykonawców' }));
		expect(screen.getByTestId('consultant-panel-mock')).toHaveAttribute(
			'data-active-view',
			'contractors'
		);
	});

	it('renders ServiceRequestDetails on /dashboard/requests/:requestId and exits via back or sidebar', async () => {
		const user = userEvent.setup();
		vi.spyOn(useAuth, 'useAuth').mockReturnValue({
			user: createUser(['CLIENT', 'CONTRACTOR']),
			isLoading: false,
			login: vi.fn(),
			logout: vi.fn(),
			register: vi.fn(),
		});

		const first = renderDashboard('/dashboard/requests/42');

		expect(screen.getByTestId('service-request-details-mock')).toHaveAttribute(
			'data-request-id',
			'42'
		);
		expect(screen.getByRole('button', { name: 'Aktualne zlecenia' })).not.toHaveAttribute(
			'aria-current'
		);

		await user.click(screen.getByRole('button', { name: 'Wróć do historii' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute(
			'data-active-view',
			'history'
		);

		first.unmount();
		const second = renderDashboard('/dashboard/requests/42');
		await user.click(screen.getByRole('button', { name: 'Nowe zlecenie' }));
		expect(screen.getByTestId('client-panel-mock')).toHaveAttribute('data-active-view', 'new');

		second.unmount();
		renderDashboard('/dashboard/requests/42');
		await user.click(screen.getByRole('tab', { name: 'Wykonawca' }));
		expect(screen.getByRole('heading', { name: 'Panel wykonawcy' })).toBeInTheDocument();
	});
});
