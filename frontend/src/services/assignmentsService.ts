import {
	adminCancelAssignment,
	adminConfirmQuality,
	adminConfirmWork,
	cancelMyAssignment,
	cancelMyServiceRequestAssignment,
	confirmQualityOnMyServiceRequest,
	confirmWorkOnMyServiceRequest,
	finishMyAssignment,
	getAssignment,
	getMyAssignment,
	getMyServiceRequestAssignment,
	listAllAssignments,
	listMyAssignments,
	startMyAssignment,
} from '../api/generated/assignments';
import type {
	Assignment,
	AssignmentList,
	CancelAssignmentInput,
	ListAllAssignmentsParams,
	ListMyAssignmentsParams,
	QualityConfirmationInput,
	WorkConfirmationInput,
} from '../api/generated/assignments-model';
import {
	getMyAssignmentComplaint,
	getMyServiceRequestComplaint,
} from '../api/generated/complaints';
import type { Complaint } from '../api/generated/complaints-model';
import { ApiError, getCsrfHeaders, unwrapApiResponse } from './apiHelpers';

export async function fetchMyAssignment(serviceRequestId: number): Promise<Assignment | null> {
	try {
		return await unwrapApiResponse<Assignment>(
			() => getMyServiceRequestAssignment(serviceRequestId),
			{
				fallbackError: 'Nie udało się pobrać szczegółów realizacji. Spróbuj ponownie.',
			}
		);
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function fetchMyComplaint(serviceRequestId: number): Promise<Complaint | null> {
	try {
		return await unwrapApiResponse<Complaint>(
			() => getMyServiceRequestComplaint(serviceRequestId),
			{
				fallbackError: 'Nie udało się pobrać szczegółów reklamacji. Spróbuj ponownie.',
			}
		);
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function submitWorkConfirmation(
	serviceRequestId: number,
	input: WorkConfirmationInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => confirmWorkOnMyServiceRequest(serviceRequestId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać potwierdzenia wykonania pracy.',
		}
	);
}

export async function submitQualityConfirmation(
	serviceRequestId: number,
	input: QualityConfirmationInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() =>
			confirmQualityOnMyServiceRequest(serviceRequestId, input, {
				headers: getCsrfHeaders(),
			}),
		{
			fallbackError: 'Nie udało się zapisać oceny jakości usługi.',
		}
	);
}

export async function cancelClientAssignment(
	serviceRequestId: number,
	input: CancelAssignmentInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() =>
			cancelMyServiceRequestAssignment(serviceRequestId, input, {
				headers: getCsrfHeaders(),
			}),
		{
			fallbackError: 'Nie udało się wykonać tej operacji.',
		}
	);
}

export async function fetchMyContractorAssignments(
	params?: ListMyAssignmentsParams
): Promise<AssignmentList> {
	return unwrapApiResponse<AssignmentList>(() => listMyAssignments(params), {
		fallbackError: 'Nie udało się pobrać listy Twoich realizacji. Spróbuj ponownie.',
	});
}

export async function fetchMyContractorAssignment(assignmentId: number): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(() => getMyAssignment(assignmentId), {
		fallbackError: 'Nie udało się pobrać szczegółów realizacji.',
	});
}

export async function startContractorAssignment(assignmentId: number): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => startMyAssignment(assignmentId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się rozpocząć wizyty.',
		}
	);
}

export async function finishContractorAssignment(assignmentId: number): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => finishMyAssignment(assignmentId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się oznaczyć zakończenia wizyty.',
		}
	);
}

export async function cancelContractorAssignment(
	assignmentId: number,
	input: CancelAssignmentInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => cancelMyAssignment(assignmentId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się anulować realizacji.',
		}
	);
}

export async function fetchContractorAssignmentComplaint(
	assignmentId: number
): Promise<Complaint | null> {
	try {
		return await unwrapApiResponse<Complaint>(() => getMyAssignmentComplaint(assignmentId), {
			fallbackError: 'Nie udało się pobrać szczegółów reklamacji.',
		});
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function fetchAdminAssignments(
	params?: ListAllAssignmentsParams
): Promise<AssignmentList> {
	return unwrapApiResponse<AssignmentList>(() => listAllAssignments(params), {
		fallbackError: 'Nie udało się pobrać listy realizacji. Spróbuj ponownie.',
	});
}

export async function fetchAdminAssignment(assignmentId: number): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(() => getAssignment(assignmentId), {
		fallbackError: 'Nie udało się pobrać szczegółów realizacji.',
	});
}

export async function confirmAdminWork(
	assignmentId: number,
	input: WorkConfirmationInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => adminConfirmWork(assignmentId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać potwierdzenia wykonania pracy (P1).',
		}
	);
}

export async function confirmAdminQuality(
	assignmentId: number,
	input: QualityConfirmationInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => adminConfirmQuality(assignmentId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać oceny jakości usługi (P2).',
		}
	);
}

export async function cancelAdminAssignment(
	assignmentId: number,
	input: CancelAssignmentInput
): Promise<Assignment> {
	return unwrapApiResponse<Assignment>(
		() => adminCancelAssignment(assignmentId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się anulować realizacji.',
		}
	);
}
