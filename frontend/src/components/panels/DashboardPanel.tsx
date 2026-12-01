import type { DashboardTabId } from '../../pages/DashboardPage';
import ClientPanel from './ClientPanel';
import type { ClientSubView } from './ClientPanel';
import ContractorPanel from './ContractorPanel';

interface DashboardPanelProps {
	activeTab: DashboardTabId;
	clientSubView: ClientSubView;
	onClientSubViewChange: (view: ClientSubView) => void;
	requestIdParam?: string;
	onBackFromRequestDetails: (targetView?: ClientSubView) => void;
	hasContractorRole: boolean;
	hasConsultantRole: boolean;
}

const DashboardPanel = ({
	activeTab,
	clientSubView,
	onClientSubViewChange,
	requestIdParam,
	onBackFromRequestDetails,
	hasContractorRole,
	hasConsultantRole,
}: DashboardPanelProps) => {
	return (
		<section className="dashboard-panel" role="tabpanel">
			{activeTab === 'client' && (
				<ClientPanel
					activeView={clientSubView}
					onViewChange={onClientSubViewChange}
					requestIdParam={requestIdParam}
					onBackFromRequestDetails={onBackFromRequestDetails}
				/>
			)}

			{activeTab === 'contractor' && (
				<ContractorPanel hasContractorRole={hasContractorRole} />
			)}

			{activeTab === 'consultant' && hasConsultantRole && (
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
	);
};

export default DashboardPanel;
