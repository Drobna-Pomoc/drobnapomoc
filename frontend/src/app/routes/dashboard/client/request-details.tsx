import { ErrorBoundary } from 'react-error-boundary';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { paths } from '@/config/paths';
import { ServiceRequestAssignment } from '@/features/assignments/components/service-request-assignment';
import { ServiceRequestOffers } from '@/features/offers/components/service-request-offers';
import { ServiceRequestDetailsView } from '@/features/service-requests/components/service-request-details-view';
import { Authorization, ROLES } from '@/lib/authorization';

export function ClientRequestDetailsRoute() {
	const { requestId = '' } = useParams<{ requestId: string }>();
	const navigate = useNavigate();

	return (
		<Authorization
			allowedRoles={[ROLES.CLIENT, ROLES.CAREGIVER]}
			forbiddenFallback={<Navigate to={paths.app.root.getHref()} replace />}
		>
			<ServiceRequestDetailsView
				key={requestId}
				requestIdParam={requestId}
				onBack={(targetView = 'active') =>
					navigate(
						targetView === 'history'
							? paths.app.client.history.getHref()
							: paths.app.client.active.getHref()
					)
				}
				renderAssignment={({ serviceRequestId, reloadKey, onAssignmentChanged }) => (
					<ErrorBoundary
						fallback={
							<div className="sr-assignment-error" role="alert">
								Nie udało się wyświetlić sekcji realizacji.
							</div>
						}
					>
						<ServiceRequestAssignment
							serviceRequestId={serviceRequestId}
							reloadKey={reloadKey}
							onAssignmentChanged={onAssignmentChanged}
						/>
					</ErrorBoundary>
				)}
				renderOffers={({
					serviceRequestId,
					serviceRequestStatus,
					reloadKey,
					onOfferAccepted,
				}) => (
					<ErrorBoundary
						fallback={
							<div className="sr-offers-error" role="alert">
								Nie udało się wyświetlić sekcji ofert.
							</div>
						}
					>
						<ServiceRequestOffers
							serviceRequestId={serviceRequestId}
							serviceRequestStatus={serviceRequestStatus}
							reloadKey={reloadKey}
							onOfferAccepted={onOfferAccepted}
						/>
					</ErrorBoundary>
				)}
			/>
		</Authorization>
	);
}

export default ClientRequestDetailsRoute;
