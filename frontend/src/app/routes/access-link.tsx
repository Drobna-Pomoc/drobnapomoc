import { useParams } from 'react-router-dom';
import { AccessLinkView } from '@/features/access-links';

export function AccessLinkRoute() {
	const { token } = useParams<{ token: string }>();
	return <AccessLinkView token={token} />;
}

export default AccessLinkRoute;
