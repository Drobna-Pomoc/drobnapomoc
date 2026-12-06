import { useState } from 'react';
import { useDictionaries } from '../../hooks/useDictionaries';
import type { AdminSubView } from '../../utils/serviceRequests';
import AdminAssignmentsView from './AdminAssignmentsView';
import AdminComplaintsView from './AdminComplaintsView';
import AdminContractorsView from './AdminContractorsView';
import AdminOffersView from './AdminOffersView';
import AdminServiceRequestsView from './AdminServiceRequestsView';
import './ClientPanel.css';
import './CaregiverClientsPanel.css';
import './ServiceRequestDetails.css';
import './ServiceRequestOffers.css';
import './ServiceRequestAssignment.css';
import './RolePanel.css';

export type { AdminSubView };

interface AdminPanelProps {
	activeView?: AdminSubView;
	onViewChange?: (view: AdminSubView) => void;
	roleLabel?: string;
}

function AdminPanel({
	activeView,
	onViewChange,
	roleLabel = 'Panel administratora',
}: AdminPanelProps) {
	const [internalView, setInternalView] = useState<AdminSubView>('servicerequests');
	const [focusedRequestId, setFocusedRequestId] = useState<number | null>(null);

	const currentView = activeView ?? internalView;
	const setView = (nextView: AdminSubView) => {
		setInternalView(nextView);
		onViewChange?.(nextView);
	};

	const { cities, categories, categoryNameById, locationByDistrictId } = useDictionaries();

	const handleInspectServiceRequest = (serviceRequestId: number) => {
		setFocusedRequestId(serviceRequestId);
		setView('servicerequests');
	};

	return (
		<div className="role-panel">
			<div className="account-settings-header">
				<h2 className="dashboard-panel-heading">{roleLabel}</h2>
			</div>

			{currentView === 'servicerequests' && (
				<AdminServiceRequestsView
					categories={categories}
					cities={cities}
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					initialRequestId={focusedRequestId}
					onClearInitialRequestId={() => setFocusedRequestId(null)}
				/>
			)}

			{currentView === 'offers' && (
				<AdminOffersView onInspectServiceRequest={handleInspectServiceRequest} />
			)}

			{currentView === 'assignments' && (
				<AdminAssignmentsView
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
				/>
			)}

			{currentView === 'contractors' && (
				<AdminContractorsView
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
				/>
			)}

			{currentView === 'complaints' && <AdminComplaintsView />}
		</div>
	);
}

export default AdminPanel;
