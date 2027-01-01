import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ContractorAssignmentsView } from '@/features/assignments';
import { ROLES, useAuthorization } from '@/lib/authorization';

export function ContractorHistoryRoute() {
	const navigate = useNavigate();
	const { checkAccess } = useAuthorization();
	const hasContractorRole = checkAccess({ allowedRoles: [ROLES.CONTRACTOR] });

	if (!hasContractorRole) {
		return <Navigate to={paths.app.contractor.profile.getHref()} replace />;
	}

	return (
		<ContractorAssignmentsView
			key="history"
			mode="history"
			onOpenActiveAssignments={() => navigate(paths.app.contractor.assignments.getHref())}
		/>
	);
}

export default ContractorHistoryRoute;
