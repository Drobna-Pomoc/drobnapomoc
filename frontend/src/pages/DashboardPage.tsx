import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ServiceRequestForm from '../components/forms/ServiceRequestForm';
import './DashboardPage.css';

type DashboardTabId = 'client' | 'contractor' | 'consultant' | 'admin' | 'settings';

interface DashboardTab {
	id: DashboardTabId;
	label: string;
}

function DashboardPage() {
	const { user, isLoading, logout } = useAuth();
	const [selectedTab, setSelectedTab] = useState<DashboardTabId | null>(null);
	const navigate = useNavigate();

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
	const hasContractorRole = user.roles.includes('CONTRACTOR');
	const hasConsultantRole = user.roles.includes('CONSULTANT');
	const hasAdminRole = user.roles.includes('ADMIN');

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

	const isValidSelection =
		selectedTab === 'settings' ||
		(selectedTab != null && roleTabs.some((tab) => tab.id === selectedTab));

	const activeTab: DashboardTabId = isValidSelection ? selectedTab : roleTabs[0].id;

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
						{roleTabs.map((tab) => (
							<button
								key={tab.id}
								type="button"
								role="tab"
								aria-selected={activeTab === tab.id}
								className={`dashboard-tab-btn${activeTab === tab.id ? ' dashboard-tab-btn-active' : ''}`}
								onClick={() => setSelectedTab(tab.id)}
							>
								{tab.label}
							</button>
						))}
					</div>
				</div>

				<div className="dashboard-sidebar-bottom">
					<button
						type="button"
						className={`dashboard-sidebar-action${activeTab === 'settings' ? ' dashboard-tab-btn-active' : ''}`}
						onClick={() => setSelectedTab('settings')}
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

					<section className="dashboard-panel" role="tabpanel">
						{activeTab === 'client' && (
							<>
								<h2 className="dashboard-panel-heading">Nowe zlecenie pomocy</h2>
								<p className="dashboard-panel-lead">
									Wypełnij poniższy formularz, aby zgłosić potrzebną pomoc.
								</p>
								<ServiceRequestForm />
							</>
						)}

						{activeTab === 'contractor' && (
							hasContractorRole ? (
								<div className="dashboard-placeholder">
									<h2 className="dashboard-panel-heading">Panel wykonawcy</h2>
									<p>Tutaj wkrótce pojawią się dostępne zlecenia w Twojej okolicy.</p>
								</div>
							) : (
								<div className="dashboard-placeholder">
									<h2 className="dashboard-panel-heading">Zostań wykonawcą</h2>
									<p>
										Twoje konto nie posiada jeszcze roli wykonawcy. Tutaj wkrótce będziesz mógł
										złożyć wniosek o dołączenie do grona naszych specjalistów.
									</p>
								</div>
							)
						)}

						{activeTab === 'consultant' && (
							<div className="dashboard-placeholder">
								<h2 className="dashboard-panel-heading">Panel konsultanta</h2>
								<p>Tutaj wkrótce pojawi się lista zgłoszeń do obsługi.</p>
							</div>
						)}

						{activeTab === 'admin' && (
							<div className="dashboard-placeholder">
								<h2 className="dashboard-panel-heading">Panel administratora</h2>
								<p>Tutaj wkrótce pojawią się narzędzia administracyjne.</p>
							</div>
						)}

						{activeTab === 'settings' && (
							<div className="dashboard-placeholder">
								<h2 className="dashboard-panel-heading">Ustawienia konta</h2>
								<p>Tutaj wkrótce będziesz mógł zarządzać danymi swojego konta.</p>
							</div>
						)}
					</section>
				</div>
			</div>
		</div>
	);
}

export default DashboardPage;
