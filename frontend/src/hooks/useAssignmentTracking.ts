import { useCallback, useEffect, useState } from 'react';
import type { Assignment } from '../api/generated/assignments-model';
import type { Complaint } from '../api/generated/complaints-model';
import type { Offer } from '../api/generated/offers-model';
import { ApiError, SERVER_CONNECTION_ERROR } from '../services/apiHelpers';
import {
	cancelClientAssignment,
	fetchMyAssignment,
	fetchMyComplaint,
	submitQualityConfirmation,
	submitWorkConfirmation,
} from '../services/assignmentsService';
import { fetchOfferForMyRequest } from '../services/offersService';

export type AssignmentActionType =
	| 'work-yes'
	| 'work-no'
	| 'quality-ok'
	| 'quality-dispute'
	| 'cancel';

const LOAD_ASSIGNMENT_ERROR = 'Nie udało się pobrać szczegółów realizacji. Spróbuj ponownie.';
const LOAD_COMPLAINT_ERROR = 'Nie udało się pobrać szczegółów reklamacji. Spróbuj ponownie.';
const LOAD_OFFER_ERROR = 'Nie udało się pobrać szczegółów zaakceptowanej oferty.';

export function useAssignmentTracking(serviceRequestId: number, reloadKey: number) {
	const [assignment, setAssignment] = useState<Assignment | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [localReloadKey, setLocalReloadKey] = useState(0);

	const [acceptedOffer, setAcceptedOffer] = useState<Offer | null>(null);
	const [offerLoadedKey, setOfferLoadedKey] = useState<string | null>(null);
	const [offerErrorState, setOfferErrorState] = useState<{ key: string; message: string } | null>(
		null
	);
	const [offerReloadKey, setOfferReloadKey] = useState(0);

	const [complaint, setComplaint] = useState<Complaint | null>(null);
	const [isLoadingComplaint, setIsLoadingComplaint] = useState(false);
	const [complaintError, setComplaintError] = useState<string | null>(null);
	const [complaintReloadKey, setComplaintReloadKey] = useState(0);

	useEffect(() => {
		let cancelled = false;

		async function loadAssignment() {
			try {
				const loaded = await fetchMyAssignment(serviceRequestId);
				if (!cancelled) {
					setAssignment(loaded);
					setError(null);
				}
			} catch (err) {
				if (!cancelled) {
					setError(
						err instanceof ApiError && err.status === 0
							? SERVER_CONNECTION_ERROR
							: LOAD_ASSIGNMENT_ERROR
					);
				}
			} finally {
				if (!cancelled) {
					setIsLoading(false);
				}
			}
		}

		void loadAssignment();
		return () => {
			cancelled = true;
		};
	}, [serviceRequestId, reloadKey, localReloadKey]);

	const assignmentOfferId = assignment?.offerId ?? null;
	const offerQueryKey =
		assignmentOfferId != null
			? `${serviceRequestId}:${assignmentOfferId}:${reloadKey}:${offerReloadKey}`
			: null;
	const isLoadingOffer = offerQueryKey != null && offerLoadedKey !== offerQueryKey;
	const offerError =
		offerQueryKey != null && offerErrorState?.key === offerQueryKey
			? offerErrorState.message
			: null;

	useEffect(() => {
		if (assignmentOfferId == null || offerQueryKey == null) {
			return;
		}
		const targetOfferId = assignmentOfferId;
		const currentKey = offerQueryKey;
		let cancelled = false;

		async function loadAcceptedOffer() {
			try {
				const loaded = await fetchOfferForMyRequest(serviceRequestId, targetOfferId);
				if (!cancelled) {
					setAcceptedOffer(loaded);
					setOfferErrorState(null);
					setOfferLoadedKey(currentKey);
				}
			} catch (err) {
				if (cancelled) {
					return;
				}
				if (err instanceof ApiError && err.status === 404) {
					setAcceptedOffer(null);
					setOfferErrorState(null);
					setOfferLoadedKey(currentKey);
					return;
				}
				setAcceptedOffer(null);
				setOfferErrorState({
					key: currentKey,
					message:
						err instanceof ApiError && err.status === 0
							? SERVER_CONNECTION_ERROR
							: LOAD_OFFER_ERROR,
				});
				setOfferLoadedKey(currentKey);
			}
		}

		void loadAcceptedOffer();
		return () => {
			cancelled = true;
		};
	}, [serviceRequestId, assignmentOfferId, offerQueryKey]);

	const shouldLoadComplaint = assignment?.status === 'DISPUTED';

	useEffect(() => {
		if (!shouldLoadComplaint) {
			return;
		}
		let cancelled = false;

		async function loadComplaint() {
			try {
				const loaded = await fetchMyComplaint(serviceRequestId);
				if (!cancelled) {
					setComplaint(loaded);
					setComplaintError(null);
				}
			} catch (err) {
				if (!cancelled) {
					setComplaintError(
						err instanceof ApiError && err.status === 0
							? SERVER_CONNECTION_ERROR
							: LOAD_COMPLAINT_ERROR
					);
				}
			} finally {
				if (!cancelled) {
					setIsLoadingComplaint(false);
				}
			}
		}

		void loadComplaint();
		return () => {
			cancelled = true;
		};
	}, [serviceRequestId, shouldLoadComplaint, reloadKey, complaintReloadKey]);

	const retryAssignment = useCallback(() => {
		setIsLoading(true);
		setError(null);
		setLocalReloadKey((prev) => prev + 1);
	}, []);

	const retryOffer = useCallback(() => {
		setOfferReloadKey((prev) => prev + 1);
	}, []);

	const retryComplaint = useCallback(() => {
		setIsLoadingComplaint(true);
		setComplaintError(null);
		setComplaintReloadKey((prev) => prev + 1);
	}, []);

	const runAction = useCallback(
		async (actionType: AssignmentActionType, trimmedText: string): Promise<string> => {
			switch (actionType) {
				case 'work-yes': {
					const updated = await submitWorkConfirmation(serviceRequestId, {
						workDone: true,
					});
					setAssignment(updated);
					return 'Dziękujemy! Praca została potwierdzona — teraz możesz ocenić jej jakość.';
				}
				case 'work-no': {
					const updated = await submitWorkConfirmation(serviceRequestId, {
						workDone: false,
					});
					setAssignment(updated);
					return 'Zgłoszenie zostało zapisane i przekazane do weryfikacji konsultanta.';
				}
				case 'quality-ok': {
					const updated = await submitQualityConfirmation(serviceRequestId, {
						qualityOk: true,
					});
					setAssignment(updated);
					return 'Dziękujemy za ocenę! Zlecenie zostało zakończone.';
				}
				case 'quality-dispute': {
					const updated = await submitQualityConfirmation(serviceRequestId, {
						qualityOk: false,
						complaintDescription: trimmedText,
					});
					setAssignment(updated);
					setIsLoadingComplaint(true);
					setComplaintReloadKey((prev) => prev + 1);
					return 'Reklamacja została zgłoszona. Nasz konsultant zajmie się sprawą.';
				}
				case 'cancel': {
					await cancelClientAssignment(serviceRequestId, { reason: trimmedText });
					setAssignment(null);
					setAcceptedOffer(null);
					return 'Realizacja została anulowana. Zlecenie wróciło do otwartych.';
				}
			}
		},
		[serviceRequestId]
	);

	return {
		assignment,
		isLoading,
		error,
		retryAssignment,
		acceptedOffer: assignmentOfferId != null ? acceptedOffer : null,
		isLoadingOffer,
		offerError,
		retryOffer,
		shouldLoadComplaint,
		complaint,
		isLoadingComplaint,
		complaintError,
		retryComplaint,
		runAction,
	};
}
