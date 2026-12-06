import { useState } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useAuth } from '../../hooks/useAuth';
import { useDictionaries } from '../../hooks/useDictionaries';
import { fetchMyContractorProfile } from '../../services/contractorsService';
import type { ContractorSubView } from '../../utils/serviceRequests';
import ContractorAssignmentsView from './ContractorAssignmentsView';
import ContractorOffersView from './ContractorOffersView';
import ContractorProfileView from './ContractorProfileView';
import ContractorServiceRequestsView from './ContractorServiceRequestsView';
import './ClientPanel.css';
import './CaregiverClientsPanel.css';
import './AccountSettingsPanel.css';
import '../forms/ServiceRequestForm.css';
import './ServiceRequestOffers.css';
import './ServiceRequestAssignment.css';
import './RolePanel.css';

export type { ContractorSubView };

interface ContractorPanelProps {
	hasContractorRole: boolean;
	activeView?: ContractorSubView;
	onViewChange?: (view: ContractorSubView) => void;
	onNavigateToAdminContractors?: () => void;
}

function ContractorPanel({
	hasContractorRole,
	activeView,
	onViewChange,
	onNavigateToAdminContractors,
}: ContractorPanelProps) {
	const { refreshUser } = useAuth();
	const [internalView, setInternalView] = useState<ContractorSubView>(
		hasContractorRole ? 'servicerequests' : 'profile'
	);

	const currentView: ContractorSubView = hasContractorRole
		? (activeView ?? internalView)
		: 'profile';

	const setView = (nextView: ContractorSubView) => {
		setInternalView(nextView);
		onViewChange?.(nextView);
	};

	const {
		cities,
		categories,
		categoryNameById,
		locationByDistrictId,
		forceReload: reloadDictionaries,
	} = useDictionaries();

	const {
		data: profile,
		setData: setProfile,
		isLoading: isLoadingProfile,
		error: profileError,
		forceReload: reloadProfile,
	} = useAsyncData(fetchMyContractorProfile);

	const handleReloadProfile = () => {
		reloadProfile();
		reloadDictionaries();
	};

	if (!hasContractorRole) {
		return (
			<ContractorProfileView
				profile={profile}
				isLoading={isLoadingProfile}
				error={profileError}
				categories={categories}
				cities={cities}
				hasContractorRole={false}
				onReload={handleReloadProfile}
				onProfileUpdated={setProfile}
				onRefreshUser={refreshUser}
				onNavigateToAdminContractors={onNavigateToAdminContractors}
			/>
		);
	}

	return (
		<div className="role-panel">
			{currentView === 'servicerequests' && (
				<ContractorServiceRequestsView
					categories={categories}
					cities={cities}
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					contractorProfile={profile}
					onOpenProfile={() => setView('profile')}
					onOpenOffers={() => setView('offers')}
				/>
			)}

			{currentView === 'offers' && (
				<ContractorOffersView
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					onOpenServiceRequests={() => setView('servicerequests')}
					onOpenAssignments={() => setView('assignments')}
				/>
			)}

			{currentView === 'assignments' && (
				<ContractorAssignmentsView
					key="active"
					mode="active"
					categories={categories}
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					onOpenHistory={() => setView('history')}
				/>
			)}

			{currentView === 'history' && (
				<ContractorAssignmentsView
					key="history"
					mode="history"
					categories={categories}
					categoryNameById={categoryNameById}
					locationByDistrictId={locationByDistrictId}
					onOpenActiveAssignments={() => setView('assignments')}
				/>
			)}

			{currentView === 'profile' && (
				<ContractorProfileView
					profile={profile}
					isLoading={isLoadingProfile}
					error={profileError}
					categories={categories}
					cities={cities}
					hasContractorRole={hasContractorRole}
					onReload={handleReloadProfile}
					onProfileUpdated={setProfile}
					onRefreshUser={refreshUser}
					onNavigateToAdminContractors={onNavigateToAdminContractors}
				/>
			)}
		</div>
	);
}

export default ContractorPanel;
