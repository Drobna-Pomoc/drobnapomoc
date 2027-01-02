import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ServiceRequestForm } from '@/features/service-requests/components/service-request-form';
import { Authorization, ROLES } from '@/lib/authorization';

export function ClientNewRoute() {
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const rawClientId = searchParams.get('clientId');
	const parsedClientId = rawClientId ? Number(rawClientId) : null;
	const initialSelectedClientId =
		parsedClientId != null && Number.isInteger(parsedClientId) && parsedClientId > 0
			? parsedClientId
			: undefined;

	return (
		<Authorization
			allowedRoles={[ROLES.CLIENT, ROLES.CAREGIVER]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<div className="client-panel">
				<h2 className="dashboard-panel-heading">Nowe zlecenie pomocy</h2>
				<p className="dashboard-panel-lead">
					Wypełnij poniższy formularz, aby zgłosić potrzebną pomoc.
				</p>
				<ServiceRequestForm
					key={initialSelectedClientId ?? 'manual'}
					initialSelectedClientId={initialSelectedClientId}
					onNavigateToClients={() => navigate(paths.app.client.clients.getHref())}
				/>
			</div>
		</Authorization>
	);
}

export default ClientNewRoute;
