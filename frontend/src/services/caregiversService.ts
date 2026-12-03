import {
	listMyClients,
	requestCaregiverLink,
	revokeMyClientLink,
	updateMyClient,
} from '../api/generated/caregivers';
import type {
	CaregiverClientInput,
	CaregiverClientLink,
	CaregiverClientLinkList,
	CaregiverLinkStatus,
	UpdateCaregiverClientInput,
} from '../api/generated/caregivers-model';
import { getCsrfHeaders, unwrapApiResponse } from './apiHelpers';

export async function fetchMyClients(
	status?: CaregiverLinkStatus
): Promise<CaregiverClientLink[]> {
	const result = await unwrapApiResponse<CaregiverClientLinkList>(
		() => listMyClients(status ? { status } : undefined),
		{
			fallbackError: 'Nie udało się pobrać listy podopiecznych. Spróbuj ponownie.',
		}
	);
	return result.data;
}

export async function createCaregiverClient(
	input: CaregiverClientInput
): Promise<CaregiverClientLink> {
	return unwrapApiResponse<CaregiverClientLink>(
		() => requestCaregiverLink(input, { headers: getCsrfHeaders() }),
		{
			expectedStatus: 201,
			fallbackError: 'Nie udało się wysłać zaproszenia dla podopiecznego.',
		}
	);
}

export async function updateCaregiverClient(
	linkId: number,
	input: UpdateCaregiverClientInput
): Promise<CaregiverClientLink> {
	return unwrapApiResponse<CaregiverClientLink>(
		() => updateMyClient(linkId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać zmian danych podopiecznego.',
		}
	);
}

export async function revokeCaregiverClient(linkId: number): Promise<CaregiverClientLink> {
	return unwrapApiResponse<CaregiverClientLink>(
		() => revokeMyClientLink(linkId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odwołać powiązania z podopiecznym.',
		}
	);
}
