import { Link } from 'react-router-dom';
import type { ServiceRequest } from '@/api/generated/service-requests-model';
import { paths } from '@/config/paths';
import { formatPln } from '@/utils/format';

export interface ServiceRequestSuccessBannerProps {
	createdRequest: ServiceRequest;
	isAuthenticated: boolean;
	showDashboardLinkOnSuccess: boolean;
}

export function ServiceRequestSuccessBanner({
	createdRequest,
	isAuthenticated,
	showDashboardLinkOnSuccess,
}: ServiceRequestSuccessBannerProps) {
	const hasEstimate =
		createdRequest.estimateMinMinor != null && createdRequest.estimateMaxMinor != null;

	return (
		<div className="sr-form-success" role="status">
			<p>Zlecenie #{createdRequest.id} zostało przyjęte!</p>
			{hasEstimate && (
				<p className="sr-form-estimate">
					Szacunkowy koszt usługi:{' '}
					<strong>
						{formatPln(createdRequest.estimateMinMinor!)} –{' '}
						{formatPln(createdRequest.estimateMaxMinor!)}
					</strong>
				</p>
			)}
			{!isAuthenticated && (
				<div className="sr-form-success-info">
					<p>
						Informacje o ofertach wykonawców oraz dalsze kroki wyślemy SMS-em na podany
						numer telefonu.
					</p>
					<p className="sr-form-success-actions">
						Chcesz wygodnie śledzić swoje zlecenia w jednym miejscu?{' '}
						<Link to={paths.auth.register.getHref()} className="sr-form-success-link">
							Załóż konto
						</Link>{' '}
						lub{' '}
						<Link to={paths.auth.login.getHref()} className="sr-form-success-link">
							Zaloguj się
						</Link>
						.
					</p>
				</div>
			)}
			{isAuthenticated && showDashboardLinkOnSuccess && (
				<p className="sr-form-success-actions">
					<Link to={paths.app.root.getHref()} className="sr-form-success-link">
						Przejdź do panelu użytkownika
					</Link>
				</p>
			)}
		</div>
	);
}
