import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { AdminOffersView } from '@/features/offers/components/admin-offers-view';
import { Authorization, ROLES } from '@/lib/authorization';

export function AdminOffersRoute() {
	const navigate = useNavigate();

	return (
		<Authorization
			allowedRoles={[ROLES.ADMIN]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<AdminOffersView
				onInspectServiceRequest={(id) =>
					navigate(paths.app.admin.requests.getHref({ id }))
				}
			/>
		</Authorization>
	);
}

export default AdminOffersRoute;
