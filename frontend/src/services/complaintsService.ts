import {
	closeComplaint,
	getComplaint,
	listAllComplaints,
	startComplaintReview,
} from '../api/generated/complaints';
import type {
	CloseComplaintInput,
	Complaint,
	ComplaintList,
	ListAllComplaintsParams,
} from '../api/generated/complaints-model';
import { getCsrfHeaders, unwrapApiResponse } from './apiHelpers';

export async function fetchAdminComplaints(
	params?: ListAllComplaintsParams
): Promise<ComplaintList> {
	return unwrapApiResponse<ComplaintList>(() => listAllComplaints(params), {
		fallbackError: 'Nie udało się pobrać listy reklamacji. Spróbuj ponownie.',
	});
}

export async function fetchAdminComplaint(complaintId: number): Promise<Complaint> {
	return unwrapApiResponse<Complaint>(() => getComplaint(complaintId), {
		fallbackError: 'Nie udało się pobrać szczegółów reklamacji.',
	});
}

export async function startAdminComplaintReview(complaintId: number): Promise<Complaint> {
	return unwrapApiResponse<Complaint>(
		() => startComplaintReview(complaintId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się rozpocząć rozpatrywania reklamacji.',
		}
	);
}

export async function closeAdminComplaint(
	complaintId: number,
	input: CloseComplaintInput
): Promise<Complaint> {
	return unwrapApiResponse<Complaint>(
		() => closeComplaint(complaintId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zamknąć reklamacji.',
		}
	);
}
