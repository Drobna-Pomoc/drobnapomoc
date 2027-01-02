import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ContractorAssignmentsView } from '@/features/assignments/components/contractor-assignments-view';
import { Authorization, ROLES } from '@/lib/authorization';

export function ContractorHistoryRoute() {
	const navigate = useNavigate();

	return (
		<Authorization
			allowedRoles={[ROLES.CONTRACTOR]}
			forbiddenFallback={<Navigate to={paths.app.contractor.profile.getHref()} replace />}
		>
			<ContractorAssignmentsView
				key="history"
				mode="history"
				onOpenActiveAssignments={() => navigate(paths.app.contractor.assignments.getHref())}
			/>
		</Authorization>
	);
}

export default ContractorHistoryRoute;
