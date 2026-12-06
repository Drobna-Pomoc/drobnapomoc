import { useState } from 'react';
import { Navigate, useMatch, useNavigate } from 'react-router-dom';
import DashboardSidebar from '../components/layout/DashboardSidebar';
import type { ClientSubmenuItem, DashboardTab } from '../components/layout/DashboardSidebar';
import DashboardPanel from '../components/panels/DashboardPanel';
import type { ClientSubView } from '../components/panels/ClientPanel';
import { useAuth } from '../hooks/useAuth';
import './DashboardPage.css';

export type DashboardTabId = 'client' | 'contractor' | 'consultant' | 'admin' | 'settings';

const BASE_CLIENT_SUBMENU_ITEMS: ClientSubmenuItem[] = [
	{ id: 'active', label: 'Aktualne zlecenia' },
	{ id: 'history', label: 'Historia zleceń' },
	{ id: 'new', label: 'Nowe zlecenie' },
];

function DashboardPage() {
	const { user, isLoading, logout } = useAuth();
	const [selectedTab, setSelectedTab] = useState<DashboardTabId | null>(null);
	const [clientSubView, setClientSubView] = useState<ClientSubView>('active');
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

	const handleBackFromRequestDetails = (targetView: ClientSubView = 'active') => {
		setClientSubView(targetView);
		setSelectedTab('client');
		navigate('/dashboard');
	};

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
				isRequestDetailsRoute={isRequestDetailsRoute}
				onSelectTab={handleSelectTab}
				onSelectClientSubView={handleSelectClientSubView}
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
						requestIdParam={isRequestDetailsRoute ? requestId : undefined}
						onBackFromRequestDetails={handleBackFromRequestDetails}
						hasContractorRole={hasContractorRole}
						hasConsultantRole={hasConsultantRole}
					/>
				</div>
			</div>
		</div>
	);
}

export default DashboardPage;
