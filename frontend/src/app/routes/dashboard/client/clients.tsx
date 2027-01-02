import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { CaregiverClientsPanel } from '@/features/caregivers/components/caregiver-clients-panel';
import { Authorization, ROLES } from '@/lib/authorization';

export function ClientClientsRoute() {
	const navigate = useNavigate();

	return (
		<Authorization
			allowedRoles={[ROLES.CAREGIVER]}
			forbiddenFallback={<Navigate to={paths.app.client.active.getHref()} replace />}
		>
			<CaregiverClientsPanel
				onCreateRequestForClient={(clientId) =>
					navigate(paths.app.client.new.getHref({ clientId }))
				}
			/>
		</Authorization>
	);
}

export default ClientClientsRoute;
