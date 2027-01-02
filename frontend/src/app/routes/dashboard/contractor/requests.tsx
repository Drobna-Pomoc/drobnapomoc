import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { useMyContractorProfile } from '@/features/contractors/api/contractors-api';
import { OfferProposalModal } from '@/features/offers/components/offer-proposal-modal';
import { ContractorServiceRequestsView } from '@/features/service-requests/components/contractor-service-requests-view';
import { Authorization, ROLES } from '@/lib/authorization';

function AuthorizedContractorRequests() {
	const navigate = useNavigate();
	const profileQuery = useMyContractorProfile();

	return (
		<ContractorServiceRequestsView
			contractorProfile={profileQuery.profile}
			onOpenProfile={() => navigate(paths.app.contractor.profile.getHref())}
			onOpenOffers={() => navigate(paths.app.contractor.offers.getHref())}
			renderOfferModal={({ target, onClose, onSubmitted }) => (
				<OfferProposalModal target={target} onClose={onClose} onSubmitted={onSubmitted} />
			)}
		/>
	);
}

export function ContractorRequestsRoute() {
	return (
		<Authorization
			allowedRoles={[ROLES.CONTRACTOR]}
			forbiddenFallback={<Navigate to={paths.app.contractor.profile.getHref()} replace />}
		>
			<AuthorizedContractorRequests />
		</Authorization>
	);
}

export default ContractorRequestsRoute;
