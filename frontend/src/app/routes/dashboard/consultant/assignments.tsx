import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { AssignmentStatus } from '@/api/generated/assignments-model';
import { paths } from '@/config/paths';
import { AdminAssignmentsView } from '@/features/assignments/components/admin-assignments-view';
import { ASSIGNMENT_STATUSES } from '@/features/assignments/utils/constants';
import { Authorization, ROLES } from '@/lib/authorization';

export function ConsultantAssignmentsRoute() {
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const rawStatus = searchParams.get('status');
	const initialStatusFilter =
		rawStatus && ASSIGNMENT_STATUSES.includes(rawStatus as AssignmentStatus)
			? (rawStatus as AssignmentStatus)
			: 'ALL';
	const rawId = searchParams.get('id');
	const parsedId = rawId ? Number(rawId) : null;
	const initialAssignmentId =
		parsedId != null && Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

	return (
		<Authorization
			allowedRoles={[ROLES.CONSULTANT]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<AdminAssignmentsView
				key={initialStatusFilter}
				initialStatusFilter={initialStatusFilter}
				initialAssignmentId={initialAssignmentId}
				onClearInitialAssignmentId={() => {
					if (searchParams.has('id')) {
						const next = new URLSearchParams(searchParams);
						next.delete('id');
						setSearchParams(next, { replace: true });
					}
				}}
				onInspectServiceRequest={(id) =>
					navigate(paths.app.consultant.requests.getHref({ id }))
				}
				heading="Realizacje i potwierdzenia P1/P2"
				lead="Rejestruj telefoniczne potwierdzenia wykonania (P1) i jakości (P2) oraz obsługuj realizacje wymagające weryfikacji."
			/>
		</Authorization>
	);
}

export default ConsultantAssignmentsRoute;
