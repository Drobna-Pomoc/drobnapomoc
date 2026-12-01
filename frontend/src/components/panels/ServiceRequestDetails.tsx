import { useState, useEffect, useMemo, useRef } from 'react';
import { getCsrfToken } from '../../api/csrf';
import { listCities, listServiceCategories } from '../../api/generated/dictionaries';
import type { City, ServiceCategory } from '../../api/generated/dictionaries-model';
import {
	cancelMyServiceRequest,
	getMyServiceRequest,
} from '../../api/generated/service-requests';
import type { ServiceRequest } from '../../api/generated/service-requests-model';
import {
	NOTIFY_TARGET_LABELS,
	REQUEST_CHANNEL_LABELS,
	SERVICE_REQUEST_ACTION_HINTS,
	SERVICE_REQUEST_PROGRESS_STEPS,
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	formatClientName,
	formatDateTime,
	formatPln,
	getProgressStepperState,
	hasActiveAssignmentStatus,
	isActiveServiceRequestStatus,
	isCancellableServiceRequestStatus,
} from '../../utils/serviceRequests';
import ConfirmModal from '../common/ConfirmModal';
import type { ClientSubView } from './ClientPanel';
import ServiceRequestAssignment from './ServiceRequestAssignment';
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

const SERVER_CONNECTION_ERROR = 'Nie udało się połączyć z serwerem. Spróbuj ponownie.';
const NOT_FOUND_ERROR = 'Nie znaleziono takiego zlecenia lub nie masz do niego dostępu.';

function formatPreferredWindow(preferredFrom?: string, preferredTo?: string): string {
	if (preferredFrom && preferredTo) {
		return `${formatDateTime(preferredFrom)} – ${formatDateTime(preferredTo)}`;
	}
	if (preferredFrom) {
		return `Od ${formatDateTime(preferredFrom)}`;
	}
	if (preferredTo) {
		return `Do ${formatDateTime(preferredTo)}`;
	}
	return 'Nie określono';
}

function formatFullAddress(
	client: ServiceRequest['client'],
	locationName?: string
): string {
	const housePart = client.apartmentNumber
		? `${client.houseNumber}/${client.apartmentNumber}`
		: client.houseNumber;
	const streetLine = `${client.street} ${housePart}`;
	return locationName
		? `${streetLine}, ${client.postalCode} ${locationName}`
		: `${streetLine}, ${client.postalCode}`;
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
	const parsedId = /^[1-9]\d*$/.test(requestIdParam) ? Number(requestIdParam) : null;
	const hasInitialRequest = initialRequest != null && initialRequest.id === parsedId;

	const [request, setRequest] = useState<ServiceRequest | null>(
		hasInitialRequest ? initialRequest : null
	);
	const [categories, setCategories] = useState<ServiceCategory[]>(initialCategories ?? []);
	const [cities, setCities] = useState<City[]>(initialCities ?? []);
	const [isLoading, setIsLoading] = useState(parsedId !== null && !hasInitialRequest);
	const [error, setError] = useState<string | null>(parsedId === null ? NOT_FOUND_ERROR : null);
	const [reloadKey, setReloadKey] = useState(0);
	const [offersReloadKey, setOffersReloadKey] = useState(0);
	const [assignmentReloadKey, setAssignmentReloadKey] = useState(0);

	const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
	const [cancelReason, setCancelReason] = useState('');
	const [cancelError, setCancelError] = useState<string | null>(null);
	const [isCancelling, setIsCancelling] = useState(false);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);

	const onRequestUpdatedRef = useRef(onRequestUpdated);
	useEffect(() => {
		onRequestUpdatedRef.current = onRequestUpdated;
	}, [onRequestUpdated]);

	const hasInitialCategories = (initialCategories?.length ?? 0) > 0;
	const hasInitialCities = (initialCities?.length ?? 0) > 0;

	useEffect(() => {
		if (parsedId === null) {
			return;
		}
		let cancelled = false;
		const showErrorOnFailure = !hasInitialRequest || reloadKey > 0;
		const fetchCategories =
			!hasInitialCategories || reloadKey > 0 ? listServiceCategories() : Promise.resolve(null);
		const fetchCities =
			!hasInitialCities || reloadKey > 0 ? listCities() : Promise.resolve(null);

		void Promise.all([getMyServiceRequest(parsedId), fetchCategories, fetchCities])
			.then(([requestRes, categoriesRes, citiesRes]) => {
				if (cancelled) {
					return;
				}
				if (requestRes.status === 200) {
					setRequest(requestRes.data);
					onRequestUpdatedRef.current?.(requestRes.data);
					if (categoriesRes && categoriesRes.status === 200) {
						setCategories(categoriesRes.data.data);
					}
					if (citiesRes && citiesRes.status === 200) {
						setCities(citiesRes.data.data);
					}
				} else if (requestRes.status === 404 || requestRes.status === 400) {
					setError(NOT_FOUND_ERROR);
				} else if (showErrorOnFailure) {
					setError('Nie udało się pobrać szczegółów zlecenia. Spróbuj ponownie.');
				}
			})
			.catch(() => {
				if (!cancelled && showErrorOnFailure) {
					setError(SERVER_CONNECTION_ERROR);
				}
			})
			.finally(() => {
				if (!cancelled) {
					setIsLoading(false);
				}
			});

		return () => {
			cancelled = true;
		};
	}, [parsedId, reloadKey, hasInitialRequest, hasInitialCategories, hasInitialCities]);

	const categoryName = useMemo(() => {
		if (!request) {
			return '';
		}
		return (
			categories.find((category) => category.id === request.categoryId)?.name ??
			`Kategoria #${request.categoryId}`
		);
	}, [categories, request]);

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
		setIsLoading(true);
		setError(null);
		setReloadKey((prev) => prev + 1);
		setOffersReloadKey((prev) => prev + 1);
		setAssignmentReloadKey((prev) => prev + 1);
	};

	const handleOfferAccepted = () => {
		if (parsedId === null) {
			return;
		}
		setReloadKey((prev) => prev + 1);
		setAssignmentReloadKey((prev) => prev + 1);
	};

	const handleAssignmentChanged = () => {
		if (parsedId === null) {
			return;
		}
		setReloadKey((prev) => prev + 1);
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
		const trimmedReason = cancelReason.trim();
		if (!trimmedReason) {
			setCancelError('Podaj powód anulowania zlecenia.');
			return;
		}
		if (trimmedReason.length > 1000) {
			setCancelError('Powód anulowania może mieć maksymalnie 1000 znaków.');
			return;
		}

		setCancelError(null);
		setIsCancelling(true);

		const csrfToken = getCsrfToken();
		const headers: Record<string, string> = csrfToken ? { 'X-XSRF-TOKEN': csrfToken } : {};

		try {
			const response = await cancelMyServiceRequest(
				request.id,
				{ reason: trimmedReason },
				{ headers }
			);
			if (response.status === 200) {
				setRequest(response.data);
				onRequestUpdatedRef.current?.(response.data);
				setOffersReloadKey((prev) => prev + 1);
				setIsCancelModalOpen(false);
				setCancelReason('');
				setStatusMessage('Zlecenie zostało anulowane.');
			} else if (response.status >= 500) {
				setCancelError(SERVER_CONNECTION_ERROR);
			} else {
				const firstFieldError =
					'errors' in response.data ? response.data.errors?.[0]?.message : undefined;
				setCancelError(
					firstFieldError ||
						response.data.message ||
						'Nie udało się anulować zlecenia.'
				);
			}
		} catch {
			setCancelError(SERVER_CONNECTION_ERROR);
		} finally {
			setIsCancelling(false);
		}
	};

	const stepperState = request ? getProgressStepperState(request.status) : null;
	const hasEstimate =
		request != null && request.estimateMinMinor != null && request.estimateMaxMinor != null;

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
					{parsedId !== null && error !== NOT_FOUND_ERROR && (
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

					{stepperState ? (
						<ol className="sr-details-stepper" aria-label="Postęp realizacji zlecenia">
							{SERVICE_REQUEST_PROGRESS_STEPS.map((step, index) => {
								const isDone = index < stepperState.completedCount;
								const isCurrent = index === stepperState.currentIndex;
								const stateClass = isDone
									? 'sr-details-step-done'
									: isCurrent
										? 'sr-details-step-current'
										: 'sr-details-step-upcoming';
								return (
									<li
										key={step.status}
										className={`sr-details-step ${stateClass}`}
										aria-current={isCurrent ? 'step' : undefined}
									>
										<span className="sr-details-step-dot" aria-hidden="true">
											{isDone ? '✓' : index + 1}
										</span>
										<span className="sr-details-step-label">{step.label}</span>
									</li>
								);
							})}
						</ol>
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

					<section className="sr-details-section" aria-labelledby="sr-details-info-heading">
						<h3 id="sr-details-info-heading" className="sr-details-section-heading">
							Szczegóły zgłoszenia
						</h3>
						<p className="sr-details-description">{request.description}</p>
						<dl className="sr-details-grid">
							<div className="sr-details-item">
								<dt>Szacunkowy koszt</dt>
								<dd>
									{hasEstimate
										? `${formatPln(request.estimateMinMinor!)} – ${formatPln(request.estimateMaxMinor!)}`
										: 'Oczekuje na wycenę'}
								</dd>
							</div>
							<div className="sr-details-item">
								<dt>Preferowany termin</dt>
								<dd>
									{formatPreferredWindow(
										request.preferredFrom,
										request.preferredTo
									)}
								</dd>
							</div>
							<div className="sr-details-item">
								<dt>Kanał zgłoszenia</dt>
								<dd>{REQUEST_CHANNEL_LABELS[request.channel]}</dd>
							</div>
							<div className="sr-details-item">
								<dt>Powiadomienia o ofertach</dt>
								<dd>{NOTIFY_TARGET_LABELS[request.notifyTarget]}</dd>
							</div>
							<div className="sr-details-item">
								<dt>Data zgłoszenia</dt>
								<dd>{formatDateTime(request.createdAt)}</dd>
							</div>
							<div className="sr-details-item">
								<dt>Ważne do</dt>
								<dd>{formatDateTime(request.expiresAt)}</dd>
							</div>
						</dl>
					</section>

					<section
						className="sr-details-section"
						aria-labelledby="sr-details-client-heading"
					>
						<h3 id="sr-details-client-heading" className="sr-details-section-heading">
							Osoba i adres wykonania usługi
						</h3>
						<dl className="sr-details-grid">
							<div className="sr-details-item">
								<dt>Osoba</dt>
								<dd>{formatClientName(request.client)}</dd>
							</div>
							<div className="sr-details-item">
								<dt>Telefon kontaktowy</dt>
								<dd>{request.client.phone}</dd>
							</div>
							<div className="sr-details-item sr-details-item-full">
								<dt>Adres</dt>
								<dd>{formatFullAddress(request.client, locationName)}</dd>
							</div>
						</dl>
					</section>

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
