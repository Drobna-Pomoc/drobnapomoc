import { useState } from 'react';
import { Navigate, useMatch, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import DashboardPanel from '../components/panels/DashboardPanel';
import type { ClientSubView } from '../components/panels/ClientPanel';
import './DashboardPage.css';

export type DashboardTabId = 'client' | 'contractor' | 'consultant' | 'admin' | 'settings';

interface DashboardTab {
	id: DashboardTabId;
	label: string;
}

const BASE_CLIENT_SUBMENU_ITEMS: { id: ClientSubView; label: string }[] = [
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

	const clientSubmenuItems: { id: ClientSubView; label: string }[] = hasCaregiverRole
		? [...BASE_CLIENT_SUBMENU_ITEMS, { id: 'clients', label: 'Moi podopieczni' }]
		: BASE_CLIENT_SUBMENU_ITEMS;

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
			<aside className="dashboard-sidebar" aria-label="Nawigacja panelu">
				<div className="dashboard-sidebar-top">
					<p className="dashboard-sidebar-title">Widok roli</p>
					<div className="dashboard-tabs" role="tablist" aria-label="Role użytkownika">
						{roleTabs.map((tab) => {
							const showClientSubmenu = tab.id === 'client' && activeTab === 'client';
							return (
								<div
									key={tab.id}
									className={`dashboard-tab-item${showClientSubmenu ? ' dashboard-tab-item-expanded' : ''}`}
									role="presentation"
								>
									<button
										type="button"
										role="tab"
										aria-selected={activeTab === tab.id}
										className={`dashboard-tab-btn${activeTab === tab.id ? ' dashboard-tab-btn-active' : ''}`}
										onClick={() => handleSelectTab(tab.id)}
									>
										{tab.label}
									</button>
									{showClientSubmenu && (
										<div
											className="dashboard-submenu"
											aria-label="Sekcje zleceniodawcy"
										>
											{clientSubmenuItems.map((item) => {
												const isCurrentSubView =
													!isRequestDetailsRoute &&
													effectiveClientSubView === item.id;
												return (
													<button
														key={item.id}
														type="button"
														aria-current={
															isCurrentSubView ? 'page' : undefined
														}
														className={`dashboard-submenu-btn${isCurrentSubView ? ' dashboard-submenu-btn-active' : ''}`}
														onClick={() =>
															handleSelectClientSubView(item.id)
														}
													>
														{item.label}
													</button>
												);
											})}
										</div>
									)}
								</div>
							);
						})}
					</div>
				</div>

				<div className="dashboard-sidebar-bottom">
					<button
						type="button"
						className={`dashboard-sidebar-action${activeTab === 'settings' ? ' dashboard-tab-btn-active' : ''}`}
						onClick={() => handleSelectTab('settings')}
					>
						Ustawienia konta
					</button>
					<button
						type="button"
						className="dashboard-sidebar-logout"
						onClick={handleLogout}
					>
						Wyloguj się
					</button>
				</div>
			</aside>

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
