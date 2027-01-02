import { Navigate, useSearchParams } from 'react-router-dom';
import type { ContractorVerificationStatus } from '@/api/generated/contractors-model';
import { paths } from '@/config/paths';
import { AdminContractorsView } from '@/features/contractors/components/admin-contractors-view';
import { CONTRACTOR_VERIFICATION_STATUSES } from '@/features/contractors/utils/constants';
import { Authorization, ROLES } from '@/lib/authorization';

export function ConsultantContractorsRoute() {
	const [searchParams, setSearchParams] = useSearchParams();
	const rawStatus = searchParams.get('status');
	const initialStatusFilter =
		rawStatus &&
		CONTRACTOR_VERIFICATION_STATUSES.includes(rawStatus as ContractorVerificationStatus)
			? (rawStatus as ContractorVerificationStatus)
			: 'ALL';
	const rawId = searchParams.get('id');
	const parsedId = rawId ? Number(rawId) : null;
	const initialAccountId =
		parsedId != null && Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null;

	return (
		<Authorization
			allowedRoles={[ROLES.CONSULTANT]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<AdminContractorsView
				key={initialStatusFilter}
				initialStatusFilter={initialStatusFilter}
				initialAccountId={initialAccountId}
				onClearInitialAccountId={() => {
					if (searchParams.has('id')) {
						const next = new URLSearchParams(searchParams);
						next.delete('id');
						setSearchParams(next, { replace: true });
					}
				}}
				heading="Weryfikacja wykonawców"
				lead="Rozpatruj wnioski o status wykonawcy, zatwierdzaj nowych specjalistów i zarządzaj zawieszeniami."
			/>
		</Authorization>
	);
}

export default ConsultantContractorsRoute;
