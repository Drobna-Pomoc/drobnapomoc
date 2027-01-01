import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { useMyContractorProfile } from '@/features/contractors';
import { OfferProposalModal } from '@/features/offers';
import { ContractorServiceRequestsView } from '@/features/service-requests';
import { ROLES, useAuthorization } from '@/lib/authorization';

export function ContractorRequestsRoute() {
	const navigate = useNavigate();
	const { checkAccess } = useAuthorization();
	const hasContractorRole = checkAccess({ allowedRoles: [ROLES.CONTRACTOR] });
	const profileQuery = useMyContractorProfile();

	if (!hasContractorRole) {
		return <Navigate to={paths.app.contractor.profile.getHref()} replace />;
	}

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

export default ContractorRequestsRoute;
