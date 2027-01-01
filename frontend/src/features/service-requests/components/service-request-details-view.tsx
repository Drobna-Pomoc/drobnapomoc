import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { z } from 'zod';
import type { City, ServiceCategory } from '@/api/generated/dictionaries-model';
import type {
	ServiceRequest,
	ServiceRequestStatus,
} from '@/api/generated/service-requests-model';
import { ConfirmModal } from '@/components/ui/confirm-modal';
import { ProgressStepper, getProgressStepperState } from '@/components/ui/progress-stepper';
import { ApiError, SERVER_CONNECTION_ERROR, getErrorMessage } from '@/lib/api-client';
import { useDictionaries } from '@/lib/dictionaries';
import { formatDistrictLocation } from '@/utils/format';
import {
	useCancelClientServiceRequest,
	useMyServiceRequestQuery,
} from '../api/service-requests-api';
import {
	REQUEST_NOT_FOUND_ERROR,
	SERVICE_REQUEST_ACTION_HINTS,
	SERVICE_REQUEST_STATUS_LABELS,
	SERVICE_REQUEST_STATUS_TONES,
	hasActiveAssignmentStatus,
	isActiveServiceRequestStatus,
	isCancellableServiceRequestStatus,
} from '../utils/constants';
import { ServiceRequestInfoSections } from './service-request-info-sections';

const LOAD_DETAILS_ERROR = 'Nie udało się pobrać szczegółów zlecenia. Spróbuj ponownie.';

const cancelReasonSchema = z
	.string()
	.trim()
	.min(1, 'Podaj powód anulowania zlecenia.')
	.max(1000, 'Powód anulowania może mieć maksymalnie 1000 znaków.');

export interface ServiceRequestDetailsAssignmentSlotContext {
	serviceRequestId: number;
	reloadKey: number;
	onAssignmentChanged: () => void;
}

export interface ServiceRequestDetailsOffersSlotContext {
	serviceRequestId: number;
	serviceRequestStatus: ServiceRequestStatus;
	reloadKey: number;
	onOfferAccepted: () => void;
}

export interface ServiceRequestDetailsViewProps {
	requestIdParam: string;
	initialRequest?: ServiceRequest;
	initialCategories?: ServiceCategory[];
	initialCities?: City[];
	onRequestUpdated?: (updated: ServiceRequest) => void;
	onBack: (targetView?: 'active' | 'history') => void;
	renderAssignment?: (ctx: ServiceRequestDetailsAssignmentSlotContext) => ReactNode;
	renderOffers?: (ctx: ServiceRequestDetailsOffersSlotContext) => ReactNode;
}

function mapDetailsError(parsedId: number | null, err: unknown): string | null {
	if (parsedId === null) {
		return REQUEST_NOT_FOUND_ERROR;
	}
	if (!err) {
		return null;
	}
	if (err instanceof ApiError && (err.status === 404 || err.status === 400)) {
		return REQUEST_NOT_FOUND_ERROR;
	}
	if (err instanceof ApiError && err.status === 0) {
		return SERVER_CONNECTION_ERROR;
	}
	return LOAD_DETAILS_ERROR;
}

export function ServiceRequestDetailsView({
	requestIdParam,
	initialRequest,
	initialCategories,
	initialCities,
	onRequestUpdated,
	onBack,
	renderAssignment,
	renderOffers,
}: ServiceRequestDetailsViewProps) {
	const parsedId = /^[1-9]\d*$/.test(requestIdParam) ? Number(requestIdParam) : null;

	const detailsQuery = useMyServiceRequestQuery(parsedId, initialRequest);
	const cancelMutation = useCancelClientServiceRequest();
	const dictionaries = useDictionaries({ initialCities, initialCategories });

	const cities = dictionaries.cities;
	const categoryNameById = dictionaries.categoryNameById;

	useEffect(() => {
		if (detailsQuery.data) {
			onRequestUpdated?.(detailsQuery.data);
		}
	}, [detailsQuery.data, onRequestUpdated]);

	const [offersReloadKey, setOffersReloadKey] = useState(0);
	const [assignmentReloadKey, setAssignmentReloadKey] = useState(0);
	const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
	const [cancelReason, setCancelReason] = useState('');
	const [cancelError, setCancelError] = useState<string | null>(null);
	const [statusMessage, setStatusMessage] = useState<string | null>(null);

	const request = detailsQuery.data ?? null;
	const isLoading = parsedId !== null && detailsQuery.isPending;
	const error = mapDetailsError(parsedId, detailsQuery.error);

	const categoryName = request
		? (categoryNameById.get(request.categoryId) ?? `Kategoria #${request.categoryId}`)
		: '';
	const locationName = request
		? formatDistrictLocation(cities, request.client.districtId)
		: undefined;

	const handleReload = () => {
		if (parsedId === null) {
			return;
		}
		void detailsQuery.refetch();
		dictionaries.forceReload();
		setOffersReloadKey((prev) => prev + 1);
		setAssignmentReloadKey((prev) => prev + 1);
	};

	const handleOfferAccepted = () => {
		if (parsedId === null) {
			return;
		}
		void detailsQuery.refetch();
		setAssignmentReloadKey((prev) => prev + 1);
	};

	const handleAssignmentChanged = () => {
		if (parsedId === null) {
			return;
		}
		void detailsQuery.refetch();
		setOffersReloadKey((prev) => prev + 1);
	};

	const handleBack = () => {
		const targetView =
			request && !isActiveServiceRequestStatus(request.status) ? 'history' : 'active';
		onBack(targetView);
	};

	const openCancelModal = () => {
		setCancelReason('');
		setCancelError(null);
		setIsCancelModalOpen(true);
	};

	const closeCancelModal = () => {
		if (cancelMutation.isPending) {
			return;
		}
		setIsCancelModalOpen(false);
		setCancelError(null);
	};

	const handleConfirmCancel = async () => {
		if (!request) {
			return;
		}
		const parsed = cancelReasonSchema.safeParse(cancelReason);
		if (!parsed.success) {
			setCancelError(parsed.error.issues[0]?.message ?? 'Podaj powód anulowania zlecenia.');
			return;
		}

		setCancelError(null);
		try {
			const cancelled = await cancelMutation.mutateAsync({
				requestId: request.id,
				input: { reason: parsed.data },
			});
			onRequestUpdated?.(cancelled);
			setOffersReloadKey((prev) => prev + 1);
			setIsCancelModalOpen(false);
			setCancelReason('');
			setStatusMessage('Zlecenie zostało anulowane.');
		} catch (err) {
			setCancelError(getErrorMessage(err));
		}
	};

	const hasStepper = request != null && getProgressStepperState(request.status) != null;
	const showStatusCallout =
		request != null && !hasStepper && !hasActiveAssignmentStatus(request.status);
	const actionHint =
		request && request.status !== 'DISPUTED'
			? SERVICE_REQUEST_ACTION_HINTS[request.status]
			: undefined;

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

					{actionHint && <p className="sr-details-hint">{actionHint}</p>}

					{hasStepper ? (
						<ProgressStepper status={request.status} variant="details" />
					) : showStatusCallout ? (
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
					) : null}

					{hasActiveAssignmentStatus(request.status) &&
						renderAssignment?.({
							serviceRequestId: request.id,
							reloadKey: assignmentReloadKey,
							onAssignmentChanged: handleAssignmentChanged,
						})}

					{renderOffers?.({
						serviceRequestId: request.id,
						serviceRequestStatus: request.status,
						reloadKey: offersReloadKey,
						onOfferAccepted: handleOfferAccepted,
					})}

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
						confirmLabel={
							cancelMutation.isPending ? 'Anulowanie...' : 'Potwierdź anulowanie'
						}
						cancelLabel="Nie, wróć"
						tone="danger"
						isSubmitting={cancelMutation.isPending}
						onConfirm={() => void handleConfirmCancel()}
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
								disabled={cancelMutation.isPending}
							/>
						</div>
					</ConfirmModal>
				</>
			)}
		</div>
	);
}
