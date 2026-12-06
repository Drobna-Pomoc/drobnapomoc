import {
	adminCancelServiceRequest,
	getOpenServiceRequest,
	getServiceRequest,
	listAllServiceRequests,
	listOpenServiceRequests,
} from '../api/generated/service-requests';
import type {
	CancelServiceRequestInput,
	ListAllServiceRequestsParams,
	ListOpenServiceRequestsParams,
	ServiceRequest,
	ServiceRequestList,
	ServiceRequestListing,
	ServiceRequestListingList,
} from '../api/generated/service-requests-model';
import { getCsrfHeaders, unwrapApiResponse } from './apiHelpers';

export async function fetchOpenServiceRequests(
	params?: ListOpenServiceRequestsParams
): Promise<ServiceRequestListingList> {
	return unwrapApiResponse<ServiceRequestListingList>(
		() => listOpenServiceRequests(params),
		{
			fallbackError: 'Nie udało się pobrać dostępnych zleceń. Spróbuj ponownie.',
		}
	);
}

export async function fetchOpenServiceRequest(
	serviceRequestId: number
): Promise<ServiceRequestListing> {
	return unwrapApiResponse<ServiceRequestListing>(
		() => getOpenServiceRequest(serviceRequestId),
		{
			fallbackError: 'Nie udało się pobrać szczegółów zgłoszenia.',
		}
	);
}

export async function fetchAdminServiceRequests(
	params?: ListAllServiceRequestsParams
): Promise<ServiceRequestList> {
	return unwrapApiResponse<ServiceRequestList>(() => listAllServiceRequests(params), {
		fallbackError: 'Nie udało się pobrać listy zgłoszeń. Spróbuj ponownie.',
	});
}

export async function fetchAdminServiceRequest(serviceRequestId: number): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(() => getServiceRequest(serviceRequestId), {
		fallbackError: 'Nie udało się pobrać szczegółów zgłoszenia.',
	});
}

export async function cancelAdminServiceRequest(
	serviceRequestId: number,
	input: CancelServiceRequestInput
): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(
		() => adminCancelServiceRequest(serviceRequestId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się anulować zgłoszenia.',
		}
	);
}
