import { useState } from 'react';
import { useDictionaries } from '../../hooks/useDictionaries';
import { ADMIN_SUBVIEWS } from '../../utils/serviceRequests';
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
		if (onViewChange) {
			onViewChange(nextView);
		} else {
			setInternalView(nextView);
		}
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

			<nav className="role-subnav" aria-label="Sekcje administracyjne">
				{ADMIN_SUBVIEWS.map((item) => {
					const isActive = currentView === item.id;
					return (
						<button
							key={item.id}
							type="button"
							aria-current={isActive ? 'page' : undefined}
							className={`role-subnav-btn${isActive ? ' role-subnav-btn-active' : ''}`}
							onClick={() => setView(item.id)}
						>
							{item.label}
						</button>
					);
				})}
			</nav>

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
