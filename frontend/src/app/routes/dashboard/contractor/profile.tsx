import { useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ContractorProfileView } from '@/features/contractors/components/contractor-profile-view';
import { POLICIES, ROLES, useAuthorization } from '@/lib/authorization';

export function ContractorProfileRoute() {
	const navigate = useNavigate();
	const { user, checkAccess } = useAuthorization();
	const canManageContractors = Boolean(user && POLICIES['operator:manage'](user));
	const hasAdminRole = checkAccess({ allowedRoles: [ROLES.ADMIN] });

	const onNavigateToAdminContractors = canManageContractors
		? () =>
				navigate(
					hasAdminRole
						? paths.app.admin.contractors.getHref()
						: paths.app.consultant.contractors.getHref()
				)
		: undefined;

	return (
		<ContractorProfileView onNavigateToAdminContractors={onNavigateToAdminContractors} />
	);
}

export default ContractorProfileRoute;
