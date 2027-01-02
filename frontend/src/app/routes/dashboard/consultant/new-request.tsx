import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ConsultantNewRequestView } from '@/features/consultant/components/consultant-new-request-view';
import { ServiceRequestForm } from '@/features/service-requests/components/service-request-form';
import { Authorization, ROLES } from '@/lib/authorization';

export function ConsultantNewRequestRoute() {
	const navigate = useNavigate();

	return (
		<Authorization
			allowedRoles={[ROLES.CONSULTANT]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<ConsultantNewRequestView
				onOpenCreatedRequest={(id) =>
					navigate(paths.app.consultant.requests.getHref({ id }))
				}
				renderForm={(onCreated) => <ServiceRequestForm onCreated={onCreated} />}
			/>
		</Authorization>
	);
}

export default ConsultantNewRequestRoute;
