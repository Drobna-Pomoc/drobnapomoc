import { Navigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ClientCaregiversPanel } from '@/features/caregivers/components/client-caregivers-panel';
import { Authorization, ROLES } from '@/lib/authorization';

export function ClientCaregiversRoute() {
	return (
		<Authorization
			allowedRoles={[ROLES.CLIENT, ROLES.CAREGIVER]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<ClientCaregiversPanel />
		</Authorization>
	);
}

export default ClientCaregiversRoute;
