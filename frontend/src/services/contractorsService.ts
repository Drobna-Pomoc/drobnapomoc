import {
	approveContractor,
	getContractorProfile,
	getMyContractorProfile,
	listContractorProfiles,
	rejectContractor,
	submitContractorApplication,
	suspendContractor,
	updateMyContractorProfile,
} from '../api/generated/contractors';
import type {
	AdminContractorProfile,
	AdminContractorProfileList,
	ContractorApplicationInput,
	ContractorProfile,
	ListContractorProfilesParams,
	RejectContractorInput,
	UpdateContractorProfileInput,
} from '../api/generated/contractors-model';
import { ApiError, getCsrfHeaders, unwrapApiResponse } from './apiHelpers';

export async function fetchMyContractorProfile(): Promise<ContractorProfile | null> {
	try {
		return await unwrapApiResponse<ContractorProfile>(() => getMyContractorProfile(), {
			fallbackError: 'Nie udało się pobrać profilu wykonawcy. Spróbuj ponownie.',
		});
	} catch (error) {
		if (error instanceof ApiError && error.status === 404) {
			return null;
		}
		throw error;
	}
}

export async function submitMyContractorApplication(
	input: ContractorApplicationInput
): Promise<ContractorProfile> {
	return unwrapApiResponse<ContractorProfile>(
		() => submitContractorApplication(input, { headers: getCsrfHeaders() }),
		{
			expectedStatus: 201,
			fallbackError: 'Nie udało się wysłać wniosku o status wykonawcy.',
		}
	);
}

export async function updateMyContractorSettings(
	input: UpdateContractorProfileInput
): Promise<ContractorProfile> {
	return unwrapApiResponse<ContractorProfile>(
		() => updateMyContractorProfile(input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zapisać ustawień profilu wykonawcy.',
		}
	);
}

export async function fetchAdminContractors(
	params?: ListContractorProfilesParams
): Promise<AdminContractorProfileList> {
	return unwrapApiResponse<AdminContractorProfileList>(
		() => listContractorProfiles(params),
		{
			fallbackError: 'Nie udało się pobrać listy wykonawców. Spróbuj ponownie.',
		}
	);
}

export async function fetchAdminContractorProfile(
	accountId: number
): Promise<AdminContractorProfile> {
	return unwrapApiResponse<AdminContractorProfile>(() => getContractorProfile(accountId), {
		fallbackError: 'Nie udało się pobrać szczegółów wykonawcy.',
	});
}

export async function approveAdminContractor(
	accountId: number
): Promise<AdminContractorProfile> {
	return unwrapApiResponse<AdminContractorProfile>(
		() => approveContractor(accountId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zatwierdzić wykonawcy.',
		}
	);
}

export async function rejectAdminContractor(
	accountId: number,
	input: RejectContractorInput
): Promise<AdminContractorProfile> {
	return unwrapApiResponse<AdminContractorProfile>(
		() => rejectContractor(accountId, input, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się odrzucić wniosku wykonawcy.',
		}
	);
}

export async function suspendAdminContractor(
	accountId: number
): Promise<AdminContractorProfile> {
	return unwrapApiResponse<AdminContractorProfile>(
		() => suspendContractor(accountId, { headers: getCsrfHeaders() }),
		{
			fallbackError: 'Nie udało się zawiesić wykonawcy.',
		}
	);
}
