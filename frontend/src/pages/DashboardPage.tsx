import { useState } from 'react';
import { Navigate, useMatch, useNavigate } from 'react-router-dom';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import type {
	AdminSubmenuItem,
	ClientSubmenuItem,
	ContractorSubmenuItem,
	DashboardTab,
} from '../components/layout/DashboardSidebar';
import { ADMIN_SUBVIEWS } from '../utils/serviceRequests';
import type { AdminSubView } from '../utils/serviceRequests';
import type { ClientSubView } from '../components/panels/ClientPanel';
import type { ContractorSubView } from '../components/panels/ContractorPanel';
import DashboardPanel from '../components/panels/DashboardPanel';
import { useAuth } from '../hooks/useAuth';
import './DashboardPage.css';

export type DashboardTabId = 'client' | 'contractor' | 'consultant' | 'admin' | 'settings';

const BASE_CLIENT_SUBMENU_ITEMS: ClientSubmenuItem[] = [
	{ id: 'active', label: 'Aktualne zlecenia' },
	{ id: 'history', label: 'Historia zleceń' },
	{ id: 'new', label: 'Nowe zlecenie' },
];

const CONTRACTOR_SUBMENU_ITEMS: ContractorSubmenuItem[] = [
	{ id: 'servicerequests', label: 'Dostępne zlecenia' },
	{ id: 'offers', label: 'Moje oferty' },
	{ id: 'assignments', label: 'Moje realizacje' },
	{ id: 'profile', label: 'Profil wykonawcy' },
];

const ADMIN_SUBMENU_ITEMS: AdminSubmenuItem[] = ADMIN_SUBVIEWS;

function DashboardPage() {
	const { user, isLoading, logout } = useAuth();
	const [selectedTab, setSelectedTab] = useState<DashboardTabId | null>(null);
	const [clientSubView, setClientSubView] = useState<ClientSubView>('active');
	const [contractorSubView, setContractorSubView] =
		useState<ContractorSubView>('servicerequests');
	const [adminSubView, setAdminSubView] = useState<AdminSubView>('servicerequests');
	const navigate = useNavigate();
	const requestDetailsMatch = useMatch('/dashboard/requests/:requestId');
	const requestId = requestDetailsMatch?.params.requestId;

	if (isLoading) {
		return (
			<div className="dashboard-loading-wrapper">
				<p className="dashboard-loading">Ładowanie...</p>
			</div>
		);
	}

	if (!user) {
		return <Navigate to="/login" replace />;
	}

	const hasClientAccess = user.roles.includes('CLIENT') || user.roles.includes('CAREGIVER');
	const hasCaregiverRole = user.roles.includes('CAREGIVER');
	const hasContractorRole = user.roles.includes('CONTRACTOR');
	const hasConsultantRole = user.roles.includes('CONSULTANT');
	const hasAdminRole = user.roles.includes('ADMIN');

	const clientSubmenuItems: ClientSubmenuItem[] = hasCaregiverRole
		? [
				...BASE_CLIENT_SUBMENU_ITEMS,
				{ id: 'clients', label: 'Moi podopieczni' },
				{ id: 'caregivers', label: 'Moi opiekunowie' },
			]
		: [...BASE_CLIENT_SUBMENU_ITEMS, { id: 'caregivers', label: 'Moi opiekunowie' }];

	const effectiveClientSubView: ClientSubView =
		clientSubView === 'clients' && !hasCaregiverRole ? 'active' : clientSubView;

	const roleTabs: DashboardTab[] = [];
	if (hasClientAccess) {
		roleTabs.push({ id: 'client', label: 'Zleceniodawca' });
	}
	if (hasContractorRole) {
		roleTabs.push({ id: 'contractor', label: 'Wykonawca' });
	}
	if (hasConsultantRole) {
		roleTabs.push({ id: 'consultant', label: 'Konsultant' });
	}
	if (hasAdminRole) {
		roleTabs.push({ id: 'admin', label: 'Administrator' });
	}
	if (!hasContractorRole) {
		roleTabs.push({ id: 'contractor', label: 'Wykonawca' });
	}

	const isRequestDetailsRoute = Boolean(requestId && hasClientAccess);

	const isValidSelection =
		selectedTab === 'settings' ||
		(selectedTab != null && roleTabs.some((tab) => tab.id === selectedTab));

	const activeTab: DashboardTabId = isRequestDetailsRoute
		? 'client'
		: isValidSelection
			? selectedTab
			: roleTabs[0].id;

	const handleSelectTab = (tabId: DashboardTabId) => {
		setSelectedTab(tabId);
		if (requestId) {
			navigate('/dashboard');
		}
	};

	const handleSelectClientSubView = (view: ClientSubView) => {
		setClientSubView(view);
		if (requestId) {
			navigate('/dashboard');
		}
	};

	const handleSelectContractorSubView = (view: ContractorSubView) => {
		setContractorSubView(view);
		if (requestId) {
			navigate('/dashboard');
		}
	};

	const handleSelectAdminSubView = (view: AdminSubView) => {
		setAdminSubView(view);
		if (requestId) {
			navigate('/dashboard');
		}
	};

	const handleBackFromRequestDetails = (targetView: ClientSubView = 'active') => {
		setClientSubView(targetView);
		setSelectedTab('client');
		navigate('/dashboard');
	};

	const handleNavigateToAdminContractors =
		hasAdminRole || hasConsultantRole
			? () => {
					setAdminSubView('contractors');
					setSelectedTab(hasAdminRole ? 'admin' : 'consultant');
					if (requestId) {
						navigate('/dashboard');
					}
				}
			: undefined;

	const handleLogout = async () => {
		await logout();
		navigate('/');
	};

	return (
		<div className="dashboard-layout">
			<DashboardSidebar
				roleTabs={roleTabs}
				activeTab={activeTab}
				clientSubmenuItems={clientSubmenuItems}
				effectiveClientSubView={effectiveClientSubView}
				contractorSubmenuItems={hasContractorRole ? CONTRACTOR_SUBMENU_ITEMS : []}
				contractorSubView={contractorSubView}
				adminSubmenuItems={hasAdminRole || hasConsultantRole ? ADMIN_SUBMENU_ITEMS : []}
				adminSubView={adminSubView}
				isRequestDetailsRoute={isRequestDetailsRoute}
				onSelectTab={handleSelectTab}
				onSelectClientSubView={handleSelectClientSubView}
				onSelectContractorSubView={handleSelectContractorSubView}
				onSelectAdminSubView={handleSelectAdminSubView}
				onLogout={handleLogout}
			/>

			<div className="dashboard-main">
				<div className="dashboard-content">
					<header className="dashboard-header">
						<h1 className="dashboard-heading">Panel użytkownika</h1>
						<p className="dashboard-welcome">Witaj, {user.firstName}!</p>
					</header>
					<DashboardPanel
						activeTab={activeTab}
						clientSubView={effectiveClientSubView}
						onClientSubViewChange={handleSelectClientSubView}
						contractorSubView={contractorSubView}
						onContractorSubViewChange={handleSelectContractorSubView}
						adminSubView={adminSubView}
						onAdminSubViewChange={handleSelectAdminSubView}
						requestIdParam={isRequestDetailsRoute ? requestId : undefined}
						onBackFromRequestDetails={handleBackFromRequestDetails}
						hasContractorRole={hasContractorRole}
						hasConsultantRole={hasConsultantRole}
						onNavigateToAdminContractors={handleNavigateToAdminContractors}
					/>
				</div>
			</div>
		</div>
	);
}

export default DashboardPage;
