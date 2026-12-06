import type { DashboardTabId } from '../../pages/DashboardPage';
import AccountSettingsPanel from './AccountSettingsPanel';
import AdminPanel from './AdminPanel';
import type { AdminSubView } from './AdminPanel';
import ClientPanel from './ClientPanel';
import type { ClientSubView } from './ClientPanel';
import ConsultantPanel from './ConsultantPanel';
import type { ConsultantSubView } from './ConsultantPanel';
import ContractorPanel from './ContractorPanel';
import type { ContractorSubView } from './ContractorPanel';

interface DashboardPanelProps {
	activeTab: DashboardTabId;
	clientSubView: ClientSubView;
	onClientSubViewChange: (view: ClientSubView) => void;
	contractorSubView: ContractorSubView;
	onContractorSubViewChange: (view: ContractorSubView) => void;
	consultantSubView: ConsultantSubView;
	onConsultantSubViewChange: (view: ConsultantSubView) => void;
	adminSubView: AdminSubView;
	onAdminSubViewChange: (view: AdminSubView) => void;
	requestIdParam?: string;
	onBackFromRequestDetails: (targetView?: ClientSubView) => void;
	hasContractorRole: boolean;
	hasConsultantRole: boolean;
	onNavigateToAdminContractors?: () => void;
}

const DashboardPanel = ({
	activeTab,
	clientSubView,
	onClientSubViewChange,
	contractorSubView,
	onContractorSubViewChange,
	consultantSubView,
	onConsultantSubViewChange,
	adminSubView,
	onAdminSubViewChange,
	requestIdParam,
	onBackFromRequestDetails,
	hasContractorRole,
	hasConsultantRole,
	onNavigateToAdminContractors,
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
				<ContractorPanel
					hasContractorRole={hasContractorRole}
					activeView={contractorSubView}
					onViewChange={onContractorSubViewChange}
					onNavigateToAdminContractors={onNavigateToAdminContractors}
				/>
			)}

			{activeTab === 'consultant' && hasConsultantRole && (
				<ConsultantPanel
					activeView={consultantSubView}
					onViewChange={onConsultantSubViewChange}
				/>
			)}

			{activeTab === 'admin' && (
				<AdminPanel
					activeView={adminSubView}
					onViewChange={onAdminSubViewChange}
					roleLabel="Panel administratora"
				/>
			)}

			{activeTab === 'settings' && <AccountSettingsPanel />}
		</section>
	);
};

export default DashboardPanel;
