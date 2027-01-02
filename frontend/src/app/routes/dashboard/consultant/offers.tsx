import { Navigate, useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { AdminOffersView } from '@/features/offers/components/admin-offers-view';
import { Authorization, ROLES } from '@/lib/authorization';

export function ConsultantOffersRoute() {
	const navigate = useNavigate();

	return (
		<Authorization
			allowedRoles={[ROLES.CONSULTANT]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<AdminOffersView
				onInspectServiceRequest={(id) =>
					navigate(paths.app.consultant.requests.getHref({ id }))
				}
				heading="Oferty wykonawców"
				lead="Wyszukuj oferty po numerze zgłoszenia lub oferty i podejmuj decyzje w imieniu klientów."
			/>
		</Authorization>
	);
}

export default ConsultantOffersRoute;
