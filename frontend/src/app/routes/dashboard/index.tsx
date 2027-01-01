import { Navigate } from 'react-router-dom';
import { getDefaultDashboardPath } from '@/components/layouts';
import { useUser } from '@/lib/auth';

export function DashboardIndexRoute() {
	const userQuery = useUser();
	const user = userQuery.data;

	if (!user) {
		return null;
	}

	return <Navigate to={getDefaultDashboardPath(user)} replace />;
}

export default DashboardIndexRoute;
