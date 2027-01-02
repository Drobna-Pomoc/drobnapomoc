import { Navigate, useSearchParams } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ConsultantConsentsView } from '@/features/consents/components/consultant-consents-view';
import { Authorization, ROLES } from '@/lib/authorization';

export function ConsultantConsentsRoute() {
	const [searchParams, setSearchParams] = useSearchParams();
	const rawClientId = searchParams.get('clientId');
	const parsedClientId = rawClientId ? Number(rawClientId) : null;
	const initialClientId =
		parsedClientId != null && Number.isInteger(parsedClientId) && parsedClientId > 0
			? parsedClientId
			: null;

	return (
		<Authorization
			allowedRoles={[ROLES.CONSULTANT]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<ConsultantConsentsView
				initialClientId={initialClientId}
				onClearInitialClientId={() => {
					if (searchParams.has('clientId')) {
						const next = new URLSearchParams(searchParams);
						next.delete('clientId');
						setSearchParams(next, { replace: true });
					}
				}}
			/>
		</Authorization>
	);
}

export default ConsultantConsentsRoute;
