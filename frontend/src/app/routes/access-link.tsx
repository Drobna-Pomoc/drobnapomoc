import { useParams } from 'react-router-dom';
import { AccessLinkView } from '@/features/access-links/components/access-link-view';

export function AccessLinkRoute() {
	const { token } = useParams<{ token: string }>();
	return <AccessLinkView token={token} />;
}

export default AccessLinkRoute;
