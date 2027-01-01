import { useNavigate } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ClientRequestsView } from '@/features/service-requests';

export function ClientActiveRoute() {
	const navigate = useNavigate();

	return (
		<ClientRequestsView
			mode="active"
			onCreateNew={() => navigate(paths.app.client.new.getHref())}
		/>
	);
}

export default ClientActiveRoute;
