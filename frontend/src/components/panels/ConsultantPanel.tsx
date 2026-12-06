import { useCallback, useState } from 'react';
import type { AssignmentStatus } from '../../api/generated/assignments-model';
import type { ComplaintStatus } from '../../api/generated/complaints-model';
import type { ContractorVerificationStatus } from '../../api/generated/contractors-model';
import type { ServiceRequestStatus } from '../../api/generated/service-requests-model';
import { useDictionaries } from '../../hooks/useDictionaries';
import type { ConsultantSubView } from '../../utils/serviceRequests';
import AdminAssignmentsView from './AdminAssignmentsView';
import AdminComplaintsView from './AdminComplaintsView';
import AdminContractorsView from './AdminContractorsView';
import AdminOffersView from './AdminOffersView';
import AdminServiceRequestsView from './AdminServiceRequestsView';
import ConsultantConsentsView from './ConsultantConsentsView';
import ConsultantNewRequestView from './ConsultantNewRequestView';
import ConsultantOverviewView from './ConsultantOverviewView';
import './ClientPanel.css';
import './CaregiverClientsPanel.css';
import './AccountSettingsPanel.css';
import './ServiceRequestDetails.css';
import './ServiceRequestOffers.css';
import './ServiceRequestAssignment.css';
import './RolePanel.css';
import './ConsultantPanel.css';

export type { ConsultantSubView };

interface ConsultantPanelProps {
	activeView?: ConsultantSubView;
	onViewChange?: (view: ConsultantSubView) => void;
}

function ConsultantPanel({ activeView, onViewChange }: ConsultantPanelProps) {
	const [internalView, setInternalView] = useState<ConsultantSubView>('overview');
	const [navigationVersion, setNavigationVersion] = useState(0);

	const [focusedRequestId, setFocusedRequestId] = useState<number | null>(null);
	const [presetRequestStatus, setPresetRequestStatus] = useState<'ALL' | ServiceRequestStatus>(
		'ALL'
	);

	const [focusedAssignmentId, setFocusedAssignmentId] = useState<number | null>(null);
	const [presetAssignmentStatus, setPresetAssignmentStatus] = useState<'ALL' | AssignmentStatus>(
		'ALL'
	);

	const [focusedComplaintId, setFocusedComplaintId] = useState<number | null>(null);
	const [presetComplaintStatus, setPresetComplaintStatus] = useState<'ALL' | ComplaintStatus>(
		'ALL'
	);

	const [focusedContractorId, setFocusedContractorId] = useState<number | null>(null);
	const [presetContractorStatus, setPresetContractorStatus] = useState<
		'ALL' | ContractorVerificationStatus
	>('ALL');

	const [presetConsentsClientId, setPresetConsentsClientId] = useState<number | null>(null);

	const currentView = activeView ?? internalView;
	const setView = useCallback(
		(nextView: ConsultantSubView) => {
			setInternalView(nextView);
			onViewChange?.(nextView);
		},
		[onViewChange]
	);

	const { cities, categories, categoryNameById, locationByDistrictId } = useDictionaries();

	const bumpNavigation = () => setNavigationVersion((prev) => prev + 1);

	const handleOpenServiceRequests = (status: 'ALL' | ServiceRequestStatus = 'ALL') => {
		setPresetRequestStatus(status);
		setFocusedRequestId(null);
		bumpNavigation();
		setView('servicerequests');
	};

	const handleInspectServiceRequest = (serviceRequestId: number) => {
		setPresetRequestStatus('ALL');
		setFocusedRequestId(serviceRequestId);
		bumpNavigation();
		setView('servicerequests');
	};

	const handleOpenAssignments = (status: 'ALL' | AssignmentStatus = 'ALL') => {
		setPresetAssignmentStatus(status);
		setFocusedAssignmentId(null);
		bumpNavigation();
		setView('assignments');
	};

	const handleOpenAssignmentDetail = (assignmentId: number) => {
		setPresetAssignmentStatus('ALL');
		setFocusedAssignmentId(assignmentId);
		bumpNavigation();
		setView('assignments');
	};

	const handleOpenComplaints = (status: 'ALL' | ComplaintStatus = 'ALL') => {
		setPresetComplaintStatus(status);
		setFocusedComplaintId(null);
		bumpNavigation();
		setView('complaints');
	};

	const handleOpenComplaintDetail = (complaintId: number) => {
		setPresetComplaintStatus('ALL');
		setFocusedComplaintId(complaintId);
		bumpNavigation();
		setView('complaints');
	};

	const handleOpenContractors = (status: 'ALL' | ContractorVerificationStatus = 'ALL') => {
		setPresetContractorStatus(status);
		setFocusedContractorId(null);
		bumpNavigation();
		setView('contractors');
	};

	const handleOpenContractorDetail = (accountId: number) => {
		setPresetContractorStatus('ALL');
		setFocusedContractorId(accountId);
		bumpNavigation();
		setView('contractors');
	};

	const handleOpenConsents = (clientId?: number) => {
		setPresetConsentsClientId(clientId ?? null);
		bumpNavigation();
		setView('consents');
	};

	const clearFocusedRequestId = useCallback(() => setFocusedRequestId(null), []);
	const clearFocusedAssignmentId = useCallback(() => setFocusedAssignmentId(null), []);
	const clearFocusedComplaintId = useCallback(() => setFocusedComplaintId(null), []);
	const clearFocusedContractorId = useCallback(() => setFocusedContractorId(null), []);
	const clearPresetConsentsClientId = useCallback(() => setPresetConsentsClientId(null), []);

	return (
		<div className="role-panel">
			<div className="consultant-panel-header">
				<h2 className="dashboard-panel-heading">Panel konsultanta</h2>
			</div>

			{currentView === 'overview' && (
				<ConsultantOverviewView
					categoryNameById={categoryNameById}
					onOpenServiceRequests={handleOpenServiceRequests}
					onOpenNewRequest={() => setView('new-request')}
					onOpenOffers={() => setView('offers')}
					onOpenAssignments={handleOpenAssignments}
					onOpenAssignmentDetail={handleOpenAssignmentDetail}
					onOpenComplaints={handleOpenComplaints}
					onOpenComplaintDetail={handleOpenComplaintDetail}
					onOpenContractors={handleOpenContractors}
					onOpenContractorDetail={handleOpenContractorDetail}
					onOpenConsents={() => handleOpenConsents()}
				/>
			)}

			{currentView === 'servicerequests' && (
				<AdminServiceRequestsView
					key={`consultant-sr-${navigationVersion}`}
					categories={categories}
					cities={cities}
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					initialRequestId={focusedRequestId}
					onClearInitialRequestId={clearFocusedRequestId}
					initialStatusFilter={presetRequestStatus}
					heading="Zgłoszenia klientów"
					lead="Przeglądaj zgłoszenia, wspieraj klientów w wyborze ofert wykonawców i anuluj otwarte zlecenia."
					onInspectClientConsents={handleOpenConsents}
				/>
			)}

			{currentView === 'new-request' && (
				<ConsultantNewRequestView onOpenCreatedRequest={handleInspectServiceRequest} />
			)}

			{currentView === 'offers' && (
				<AdminOffersView
					onInspectServiceRequest={handleInspectServiceRequest}
					heading="Oferty wykonawców"
					lead="Wyszukuj oferty po numerze zgłoszenia lub oferty i podejmuj decyzje w imieniu klientów."
				/>
			)}

			{currentView === 'assignments' && (
				<AdminAssignmentsView
					key={`consultant-assign-${navigationVersion}`}
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					initialStatusFilter={presetAssignmentStatus}
					initialAssignmentId={focusedAssignmentId}
					onClearInitialAssignmentId={clearFocusedAssignmentId}
					onInspectServiceRequest={handleInspectServiceRequest}
					heading="Realizacje i potwierdzenia P1/P2"
					lead="Rejestruj telefoniczne potwierdzenia wykonania (P1) i jakości (P2) oraz obsługuj realizacje wymagające weryfikacji."
				/>
			)}

			{currentView === 'complaints' && (
				<AdminComplaintsView
					key={`consultant-complaints-${navigationVersion}`}
					initialStatusFilter={presetComplaintStatus}
					initialComplaintId={focusedComplaintId}
					onClearInitialComplaintId={clearFocusedComplaintId}
					onInspectServiceRequest={handleInspectServiceRequest}
					heading="Reklamacje klientów"
					lead="Rozpatruj otwarte reklamacje po negatywnej ocenie jakości (P2) i zapisuj ostateczne decyzje."
				/>
			)}

			{currentView === 'contractors' && (
				<AdminContractorsView
					key={`consultant-contractors-${navigationVersion}`}
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					initialStatusFilter={presetContractorStatus}
					initialAccountId={focusedContractorId}
					onClearInitialAccountId={clearFocusedContractorId}
					heading="Weryfikacja wykonawców"
					lead="Rozpatruj wnioski o status wykonawcy, zatwierdzaj nowych specjalistów i zarządzaj zawieszeniami."
				/>
			)}

			{currentView === 'consents' && (
				<ConsultantConsentsView
					key={`consultant-consents-${navigationVersion}`}
					initialClientId={presetConsentsClientId}
					onClearInitialClientId={clearPresetConsentsClientId}
				/>
			)}
		</div>
	);
}

export default ConsultantPanel;
