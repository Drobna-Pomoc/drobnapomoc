import { Navigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ClientRequestsView } from '@/features/service-requests/components/client-requests-view';
import { Authorization, ROLES } from '@/lib/authorization';

export function ClientHistoryRoute() {
	return (
		<Authorization
			allowedRoles={[ROLES.CLIENT, ROLES.CAREGIVER]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<ClientRequestsView mode="history" />
		</Authorization>
	);
}

export default ClientHistoryRoute;
