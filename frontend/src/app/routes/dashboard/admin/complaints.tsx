import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { ComplaintStatus } from '@/api/generated/complaints-model';
import { paths } from '@/config/paths';
import { AdminComplaintsView } from '@/features/complaints/components/admin-complaints-view';
import { COMPLAINT_STATUSES } from '@/features/complaints/utils/constants';
import { Authorization, ROLES } from '@/lib/authorization';

export function AdminComplaintsRoute() {
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const rawStatus = searchParams.get('status');
	const initialStatusFilter =
		rawStatus && COMPLAINT_STATUSES.includes(rawStatus as ComplaintStatus)
			? (rawStatus as ComplaintStatus)
			: 'ALL';
	const rawId = searchParams.get('id');
	const parsedId = rawId ? Number(rawId) : null;
	const initialComplaintId =
		parsedId != null && Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

	return (
		<Authorization
			allowedRoles={[ROLES.ADMIN]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<AdminComplaintsView
				key={initialStatusFilter}
				initialStatusFilter={initialStatusFilter}
				initialComplaintId={initialComplaintId}
				onClearInitialComplaintId={() => {
					if (searchParams.has('id')) {
						const next = new URLSearchParams(searchParams);
						next.delete('id');
						setSearchParams(next, { replace: true });
					}
				}}
				onInspectServiceRequest={(id) =>
					navigate(paths.app.admin.requests.getHref({ id }))
				}
			/>
		</Authorization>
	);
}

export default AdminComplaintsRoute;
