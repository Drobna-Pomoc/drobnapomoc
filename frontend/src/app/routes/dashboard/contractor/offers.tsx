import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ContractorOffersView } from '@/features/offers/components/contractor-offers-view';
import { Authorization, ROLES } from '@/lib/authorization';

export function ContractorOffersRoute() {
	const navigate = useNavigate();

	return (
		<Authorization
			allowedRoles={[ROLES.CONTRACTOR]}
			forbiddenFallback={<Navigate to={paths.app.contractor.profile.getHref()} replace />}
		>
			<ContractorOffersView
				onOpenServiceRequests={() => navigate(paths.app.contractor.requests.getHref())}
				onOpenAssignments={() => navigate(paths.app.contractor.assignments.getHref())}
			/>
		</Authorization>
	);
}

export default ContractorOffersRoute;
