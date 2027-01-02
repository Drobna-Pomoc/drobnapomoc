import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { ServiceRequestStatus } from '@/api/generated/service-requests-model';
import { paths } from '@/config/paths';
import { AdminServiceRequestsView } from '@/features/service-requests/components/admin-service-requests-view';
import { ALL_SERVICE_REQUEST_STATUSES } from '@/features/service-requests/utils/constants';
import { Authorization, ROLES } from '@/lib/authorization';

export function ConsultantRequestsRoute() {
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const rawStatus = searchParams.get('status');
	const initialStatusFilter =
		rawStatus && ALL_SERVICE_REQUEST_STATUSES.includes(rawStatus as ServiceRequestStatus)
			? (rawStatus as ServiceRequestStatus)
			: 'ALL';
	const rawId = searchParams.get('id');
	const parsedId = rawId ? Number(rawId) : null;
	const initialRequestId =
		parsedId != null && Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

	return (
		<Authorization
			allowedRoles={[ROLES.CONSULTANT]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<AdminServiceRequestsView
				key={initialStatusFilter}
				initialStatusFilter={initialStatusFilter}
				initialRequestId={initialRequestId}
				onClearInitialRequestId={() => {
					if (searchParams.has('id')) {
						const next = new URLSearchParams(searchParams);
						next.delete('id');
						setSearchParams(next, { replace: true });
					}
				}}
				heading="Zgłoszenia klientów"
				lead="Przeglądaj zgłoszenia, wspieraj klientów w wyborze ofert wykonawców i anuluj otwarte zlecenia."
				onInspectClientConsents={(clientId) =>
					navigate(paths.app.consultant.consents.getHref({ clientId }))
				}
			/>
		</Authorization>
	);
}

export default ConsultantRequestsRoute;
