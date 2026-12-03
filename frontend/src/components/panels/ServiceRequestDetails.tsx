import { useMemo, useState } from 'react';
import type { City, ServiceCategory } from '../../api/generated/dictionaries-model';
import type { ServiceRequest } from '../../api/generated/service-requests-model';
import { useDictionaries } from '../../hooks/useDictionaries';
import {
	REQUEST_NOT_FOUND_ERROR,
	useServiceRequestDetails,
} from '../../hooks/useServiceRequestDetails';
import { getErrorMessage } from '../../services/apiHelpers';
import {
	SERVICE_REQUEST_ACTION_HINTS,
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	getProgressStepperState,
	hasActiveAssignmentStatus,
	isActiveServiceRequestStatus,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import { validateTextLength } from '../../utils/validators';
import ConfirmModal from '../common/ConfirmModal';
import ProgressStepper from '../common/ProgressStepper';
import type { ClientSubView } from './ClientPanel';
import ServiceRequestAssignment from './ServiceRequestAssignment';
import ServiceRequestInfoSections from './ServiceRequestInfoSections';
import ServiceRequestOffers from './ServiceRequestOffers';
import './ServiceRequestDetails.css';

interface ServiceRequestDetailsProps {
	requestIdParam: string;
	initialRequest?: ServiceRequest;
	initialCategories?: ServiceCategory[];
	initialCities?: City[];
	onRequestUpdated?: (updated: ServiceRequest) => void;
	onPendingOffersCountChange?: (requestId: number, pendingCount: number) => void;
	onBack: (targetView?: ClientSubView) => void;
}

function ServiceRequestDetails({
	requestIdParam,
	initialRequest,
	initialCategories,
	initialCities,
	onRequestUpdated,
	onPendingOffersCountChange,
	onBack,
}: ServiceRequestDetailsProps) {
	const {
		parsedId,
		request,
		isLoading,
		error,
		reloadDetails,
		cancelRequest,
	} = useServiceRequestDetails({
		requestIdParam,
		initialRequest,
		onRequestUpdated,
	});

	const {
		cities,
		categoryNameById,
		forceReload: reloadDictionaries,
	} = useDictionaries({
		initialCities,
		initialCategories,
	});

	const [offersReloadKey, setOffersReloadKey] = useState(0);
	const [assignmentReloadKey, setAssignmentReloadKey] = useState(0);
	const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
	const [cancelReason, setCancelReason] = useState('');
	const [cancelError, setCancelError] = useState<string | null>(null);
	const [isCancelling, setIsCancelling] = useState(false);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);

	const categoryName = request
		? (categoryNameById.get(request.categoryId) ?? `Kategoria #${request.categoryId}`)
		: '';

	const locationName = useMemo(() => {
		if (!request) {
			return undefined;
		}
		for (const city of cities) {
			const district = city.districts.find((d) => d.id === request.client.districtId);
			if (district) {
				return `${city.name} (${district.name})`;
			}
		}
		return undefined;
	}, [cities, request]);

	const handleReload = () => {
		if (parsedId === null) {
			return;
		}
		reloadDetails(true);
		reloadDictionaries();
		setOffersReloadKey((prev) => prev + 1);
		setAssignmentReloadKey((prev) => prev + 1);
	};

	const handleOfferAccepted = () => {
		if (parsedId === null) {
			return;
		}
		reloadDetails(false);
		setAssignmentReloadKey((prev) => prev + 1);
	};

	const handleAssignmentChanged = () => {
		if (parsedId === null) {
			return;
		}
		reloadDetails(false);
		setOffersReloadKey((prev) => prev + 1);
	};

	const handleBack = () => {
		const targetView: ClientSubView =
			request && !isActiveServiceRequestStatus(request.status) ? 'history' : 'active';
		onBack(targetView);
	};

	const openCancelModal = () => {
		setCancelReason('');
		setCancelError(null);
		setIsCancelModalOpen(true);
	};

	const closeCancelModal = () => {
		if (isCancelling) {
			return;
		}
		setIsCancelModalOpen(false);
		setCancelError(null);
	};

	const handleConfirmCancel = async () => {
		if (!request) {
			return;
		}
		const validationError = validateTextLength(cancelReason, {
			emptyMessage: 'Podaj powód anulowania zlecenia.',
			maxLength: 1000,
			maxMessage: 'Powód anulowania może mieć maksymalnie 1000 znaków.',
		});
		if (validationError) {
			setCancelError(validationError);
			return;
		}

		setCancelError(null);
		setIsCancelling(true);
		try {
			await cancelRequest(cancelReason.trim());
			setOffersReloadKey((prev) => prev + 1);
			setIsCancelModalOpen(false);
			setCancelReason('');
			setStatusMessage('Zlecenie zostało anulowane.');
		} catch (err) {
			setCancelError(getErrorMessage(err));
		} finally {
			setIsCancelling(false);
		}
	};

	const hasStepper = request != null && getProgressStepperState(request.status) != null;

	return (
		<div className="sr-details">
			<div className="sr-details-topbar">
				<button type="button" className="sr-details-back-btn" onClick={handleBack}>
					← Wróć do listy zleceń
				</button>
				{!isLoading && parsedId !== null && (
					<button type="button" className="sr-details-refresh-btn" onClick={handleReload}>
						Odśwież
					</button>
				)}
			</div>

			{isLoading && <p className="sr-details-state">Ładowanie szczegółów zlecenia...</p>}

			{!isLoading && error && (
				<div className="sr-details-error" role="alert">
					<p>{error}</p>
					{parsedId !== null && error !== REQUEST_NOT_FOUND_ERROR && (
						<button
							type="button"
							className="sr-details-refresh-btn"
							onClick={handleReload}
						>
							Spróbuj ponownie
						</button>
					)}
				</div>
			)}

			{!isLoading && !error && request && (
				<>
					{statusMessage && (
						<div className="sr-details-success" role="status">
							{statusMessage}
						</div>
					)}

					<div className="sr-details-header">
						<div>
							<p className="sr-details-id">Zlecenie #{request.id}</p>
							<h2 className="dashboard-panel-heading sr-details-title">
								{categoryName}
							</h2>
						</div>
						<span
							className={`sr-details-badge sr-details-badge-${SERVICE_REQUEST_STATUS_TONES[request.status]}`}
						>
							{SERVICE_REQUEST_STATUS_LABELS[request.status]}
						</span>
					</div>

					{SERVICE_REQUEST_ACTION_HINTS[request.status] && (
						<p className="sr-details-hint">
							{SERVICE_REQUEST_ACTION_HINTS[request.status]}
						</p>
					)}

					{hasStepper ? (
						<ProgressStepper status={request.status} variant="details" />
					) : (
						<div
							className={`sr-details-callout sr-details-callout-${SERVICE_REQUEST_STATUS_TONES[request.status]}`}
						>
							<p className="sr-details-callout-title">
								Status: {SERVICE_REQUEST_STATUS_LABELS[request.status]}
							</p>
							{request.cancelReason && (
								<p className="sr-details-callout-text">
									<strong>Powód anulowania:</strong> {request.cancelReason}
								</p>
							)}
						</div>
					)}

					{hasActiveAssignmentStatus(request.status) && (
						<ServiceRequestAssignment
							serviceRequestId={request.id}
							reloadKey={assignmentReloadKey}
							onAssignmentChanged={handleAssignmentChanged}
						/>
					)}

					<ServiceRequestOffers
						serviceRequestId={request.id}
						serviceRequestStatus={request.status}
						reloadKey={offersReloadKey}
						onOfferAccepted={handleOfferAccepted}
						onPendingCountChange={onPendingOffersCountChange}
					/>

					<ServiceRequestInfoSections request={request} locationName={locationName} />

					{isCancellableServiceRequestStatus(request.status) && (
						<div className="sr-details-danger-zone">
							<div>
								<h3 className="sr-details-danger-title">Anulowanie zlecenia</h3>
								<p className="sr-details-danger-text">
									Możesz anulować zlecenie, dopóki nie zostanie wybrana oferta
									wykonawcy.
								</p>
							</div>
							<button
								type="button"
								className="sr-details-cancel-btn"
								onClick={openCancelModal}
							>
								Anuluj zlecenie
							</button>
						</div>
					)}

					<ConfirmModal
						isOpen={isCancelModalOpen}
						title={`Anulować zlecenie #${request.id}?`}
						description="Anulowanie zlecenia jest nieodwracalne. Wszystkie oczekujące oferty wykonawców dla tego zlecenia zostaną automatycznie anulowane."
						confirmLabel={isCancelling ? 'Anulowanie...' : 'Potwierdź anulowanie'}
						cancelLabel="Nie, wróć"
						tone="danger"
						isSubmitting={isCancelling}
						onConfirm={handleConfirmCancel}
						onCancel={closeCancelModal}
					>
						{cancelError && (
							<p className="sr-details-modal-error" role="alert">
								{cancelError}
							</p>
						)}
						<div className="sr-details-modal-field">
							<label htmlFor="sr-cancel-reason" className="sr-details-modal-label">
								Powód anulowania:
							</label>
							<textarea
								id="sr-cancel-reason"
								className="sr-details-modal-textarea"
								rows={3}
								value={cancelReason}
								onChange={(e) => setCancelReason(e.target.value)}
								placeholder="Np. problem został już rozwiązany lub zmiana planów..."
								disabled={isCancelling}
							/>
						</div>
					</ConfirmModal>
				</>
			)}
		</div>
	);
}

export default ServiceRequestDetails;
