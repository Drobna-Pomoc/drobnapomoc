import {
	cancelMyServiceRequestAssignment,
	confirmQualityOnMyServiceRequest,
	confirmWorkOnMyServiceRequest,
	getMyServiceRequestAssignment,
} from '../api/generated/assignments';
import type {
	Assignment,
	CancelAssignmentInput,
	QualityConfirmationInput,
	WorkConfirmationInput,
} from '../api/generated/assignments-model';
import { getMyServiceRequestComplaint } from '../api/generated/complaints';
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
