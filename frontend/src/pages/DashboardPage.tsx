import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ServiceRequestForm from '../components/forms/ServiceRequestForm';
import './DashboardPage.css';

type DashboardTabId = 'client' | 'contractor' | 'consultant' | 'admin';

interface DashboardTab {
	id: DashboardTabId;
	label: string;
}

function DashboardPage() {
	const { user, isLoading } = useAuth();
	const [selectedTab, setSelectedTab] = useState<DashboardTabId | null>(null);

	if (isLoading) {
		return (
			<div className="dashboard-page-wrapper">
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

	const tabs: DashboardTab[] = [];
	if (hasClientAccess) {
		tabs.push({ id: 'client', label: 'Zleceniodawca' });
	}
	if (hasContractorRole) {
		tabs.push({ id: 'contractor', label: 'Wykonawca' });
	}
	if (hasConsultantRole) {
		tabs.push({ id: 'consultant', label: 'Konsultant' });
	}
	if (hasAdminRole) {
		tabs.push({ id: 'admin', label: 'Administrator' });
	}
	if (!hasContractorRole) {
		tabs.push({ id: 'contractor', label: 'Wykonawca' });
	}

	const activeTab: DashboardTabId =
		selectedTab && tabs.some((tab) => tab.id === selectedTab)
			? selectedTab
			: tabs[0].id;

	return (
		<div className="dashboard-page-wrapper">
			<header className="dashboard-header">
				<h1 className="dashboard-heading">Panel użytkownika</h1>
				<p className="dashboard-welcome">Witaj, {user.firstName}!</p>
			</header>

			<div className="dashboard-tabs" role="tablist" aria-label="Role użytkownika">
				{tabs.map((tab) => (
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
			</section>
		</div>
	);
}

export default DashboardPage;
