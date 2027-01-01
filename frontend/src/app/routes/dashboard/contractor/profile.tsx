import { useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ContractorProfileView } from '@/features/contractors';
import { ROLES, useAuthorization } from '@/lib/authorization';

export function ContractorProfileRoute() {
	const navigate = useNavigate();
	const { checkAccess } = useAuthorization();
	const hasAdminRole = checkAccess({ allowedRoles: [ROLES.ADMIN] });
	const hasConsultantRole = checkAccess({ allowedRoles: [ROLES.CONSULTANT] });

	const onNavigateToAdminContractors =
		hasAdminRole || hasConsultantRole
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
