import {
	cancelMyServiceRequest,
	createServiceRequest,
	getMyServiceRequest,
	listMyServiceRequests,
} from '../api/generated/service-requests';
import type {
	CancelServiceRequestInput,
	CreateServiceRequestInput,
	ListMyServiceRequestsParams,
	ServiceRequest,
	ServiceRequestList,
} from '../api/generated/service-requests-model';
import { getCsrfHeaders, unwrapApiResponse } from './apiHelpers';

export async function fetchMyServiceRequestsPage(
	params?: ListMyServiceRequestsParams
): Promise<ServiceRequestList> {
	return unwrapApiResponse<ServiceRequestList>(() => listMyServiceRequests(params), {
		fallbackError: 'Nie udało się pobrać listy zleceń. Spróbuj ponownie.',
	});
}

export async function fetchMyServiceRequests(
	params?: ListMyServiceRequestsParams
): Promise<ServiceRequest[]> {
	const result = await fetchMyServiceRequestsPage(params);
	return result.data;
}

export async function fetchMyServiceRequest(requestId: number): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(() => getMyServiceRequest(requestId), {
		fallbackError: 'Nie udało się pobrać szczegółów zlecenia. Spróbuj ponownie.',
	});
}

export async function submitServiceRequest(
	input: CreateServiceRequestInput
): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(
		() => createServiceRequest(input, { headers: getCsrfHeaders() }),
		{
			expectedStatus: 201,
			fallbackError: 'Nie udało się wysłać zlecenia',
		}
	);
}

export async function cancelClientServiceRequest(
	requestId: number,
	input: CancelServiceRequestInput
): Promise<ServiceRequest> {
	return unwrapApiResponse<ServiceRequest>(
		() => cancelMyServiceRequest(requestId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się anulować zlecenia.',
		}
	);
}
