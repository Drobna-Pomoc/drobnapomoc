import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as csrf from '../src/api/csrf';
import * as dictionariesApi from '../src/api/generated/dictionaries';
import * as serviceRequestsApi from '../src/api/generated/service-requests';
import * as offersApi from '../src/api/generated/offers';
import * as assignmentsApi from '../src/api/generated/assignments';
import * as complaintsApi from '../src/api/generated/complaints';
import * as caregiversApi from '../src/api/generated/caregivers';
import * as authApi from '../src/api/generated/auth';
import { loginService, logoutService, registerService } from '../src/services/authService';
import {
	ApiError,
	SERVER_CONNECTION_ERROR,
	extractApiErrorMessage,
	getCsrfHeaders,
	getErrorMessage,
	unwrapApiResponse,
} from '../src/services/apiHelpers';
import {
	fetchCities,
	fetchServiceCategories,
} from '../src/services/dictionariesService';
import {
	cancelClientServiceRequest,
	fetchMyServiceRequest,
	fetchMyServiceRequests,
	fetchMyServiceRequestsPage,
	submitServiceRequest,
} from '../src/services/clientRequestsService';
import {
	acceptClientOffer,
	fetchOfferForMyRequest,
	fetchOffersForMyRequest,
	rejectClientOffer,
} from '../src/services/offersService';
import {
	cancelClientAssignment,
	fetchMyAssignment,
	fetchMyComplaint,
	submitQualityConfirmation,
	submitWorkConfirmation,
} from '../src/services/assignmentsService';
import {
	createCaregiverClient,
	fetchMyClient,
	fetchMyClients,
	revokeCaregiverClient,
	updateCaregiverClient,
} from '../src/services/caregiversService';

vi.mock('../src/api/generated/dictionaries', () => ({
	listCities: vi.fn(),
	listServiceCategories: vi.fn(),
}));

vi.mock('../src/api/generated/service-requests', () => ({
	listMyServiceRequests: vi.fn(),
	getMyServiceRequest: vi.fn(),
	createServiceRequest: vi.fn(),
	cancelMyServiceRequest: vi.fn(),
}));

vi.mock('../src/api/generated/offers', () => ({
	listOffersForMyServiceRequest: vi.fn(),
	getOfferForMyServiceRequest: vi.fn(),
	acceptOffer: vi.fn(),
	rejectOffer: vi.fn(),
}));

vi.mock('../src/api/generated/assignments', () => ({
	getMyServiceRequestAssignment: vi.fn(),
	confirmWorkOnMyServiceRequest: vi.fn(),
	confirmQualityOnMyServiceRequest: vi.fn(),
	cancelMyServiceRequestAssignment: vi.fn(),
}));

vi.mock('../src/api/generated/complaints', () => ({
	getMyServiceRequestComplaint: vi.fn(),
}));

vi.mock('../src/api/generated/auth', () => ({
	login: vi.fn(),
	logout: vi.fn(),
	register: vi.fn(),
	getCurrentUser: vi.fn(),
}));

vi.mock('../src/api/generated/caregivers', () => ({
	listMyClients: vi.fn(),
	getMyClient: vi.fn(),
	requestCaregiverLink: vi.fn(),
	updateMyClient: vi.fn(),
	revokeMyClientLink: vi.fn(),
}));

describe('API helpers and domain services', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue('xsrf-123');
	});

	describe('apiHelpers', () => {
		it('builds CSRF headers only when token is present', () => {
			expect(getCsrfHeaders()).toEqual({ 'X-XSRF-TOKEN': 'xsrf-123' });
			vi.spyOn(csrf, 'getCsrfToken').mockReturnValueOnce(null);
			expect(getCsrfHeaders()).toEqual({});
		});

		it('extracts field error, message, or fallback', () => {
			expect(
				extractApiErrorMessage(
					{ message: 'Ogólny', errors: [{ message: 'Błąd pola' }] },
					'Domyślny'
				)
			).toBe('Błąd pola');
			expect(extractApiErrorMessage({ message: 'Ogólny' }, 'Domyślny')).toBe('Ogólny');
			expect(extractApiErrorMessage(null, 'Domyślny')).toBe('Domyślny');
		});

		it('unwraps expected status and throws ApiError for network, 5xx, and 4xx errors', async () => {
			const ok = await unwrapApiResponse(() => Promise.resolve({ status: 200, data: 'ok' }), {
				fallbackError: 'Err',
			});
			expect(ok).toBe('ok');

			await expect(
				unwrapApiResponse(() => Promise.reject(new TypeError('Failed to fetch')), {
					fallbackError: 'Err',
				})
			).rejects.toMatchObject({
				name: 'ApiError',
				message: SERVER_CONNECTION_ERROR,
				status: 0,
			});

			await expect(
				unwrapApiResponse(() => Promise.resolve({ status: 503, data: {} }), {
					fallbackError: 'Err',
				})
			).rejects.toMatchObject({
				message: SERVER_CONNECTION_ERROR,
				status: 503,
			});

			await expect(
				unwrapApiResponse(
					() =>
						Promise.resolve({
							status: 409,
							data: { code: 'CONFLICT', message: 'Konflikt stanu' },
						}),
					{ fallbackError: 'Err' }
				)
			).rejects.toMatchObject({
				message: 'Konflikt stanu',
				status: 409,
				code: 'CONFLICT',
			});
		});

		it('reads message from Error instances or returns fallback', () => {
			expect(getErrorMessage(new ApiError('Błąd API', 400))).toBe('Błąd API');
			expect(getErrorMessage('unknown', 'Fallback')).toBe('Fallback');
		});
	});

	describe('authService', () => {
		const user = { id: 1, email: 'anna@example.com' } as never;
		const credentials = { email: 'anna@example.com', password: 'Zielony-Rower-42' };

		it('loginService sends the credentials as a form with the CSRF header and returns the current user', async () => {
			vi.mocked(authApi.login).mockResolvedValueOnce({ status: 204, data: undefined, headers: new Headers() } as never);
			vi.mocked(authApi.getCurrentUser).mockResolvedValueOnce({ status: 200, data: user, headers: new Headers() });

			expect(await loginService(credentials)).toBe(user);
			expect(authApi.login).toHaveBeenCalledWith(credentials, { headers: { 'X-XSRF-TOKEN': 'xsrf-123' } });
		});

		it('loginService fetches a CSRF cookie first when there is none', async () => {
			vi.mocked(csrf.getCsrfToken).mockReturnValueOnce(null).mockReturnValue('fresh-token');
			vi.mocked(authApi.getCurrentUser)
				.mockResolvedValueOnce({ status: 401, data: {}, headers: new Headers() } as never)
				.mockResolvedValueOnce({ status: 200, data: user, headers: new Headers() });
			vi.mocked(authApi.login).mockResolvedValueOnce({ status: 204, data: undefined, headers: new Headers() } as never);

			expect(await loginService(credentials)).toBe(user);
			expect(authApi.getCurrentUser).toHaveBeenCalledTimes(2);
			expect(authApi.login).toHaveBeenCalledWith(credentials, { headers: { 'X-XSRF-TOKEN': 'fresh-token' } });
		});

		it('loginService throws the API message on 401', async () => {
			vi.mocked(authApi.login).mockResolvedValueOnce({
				status: 401,
				data: { code: 'INVALID_CREDENTIALS', message: 'Niepoprawny email lub hasło.' },
				headers: new Headers(),
			} as never);

			await expect(loginService(credentials)).rejects.toThrow('Niepoprawny email lub hasło.');
		});

		it('registerService sends the CSRF header and logs in after 201', async () => {
			const input = { ...credentials, firstName: 'Anna', lastName: 'Kowalska', phone: '+48123456789', dataProcessingConsent: true };
			vi.mocked(authApi.register).mockResolvedValueOnce({ status: 201, data: user, headers: new Headers() });
			vi.mocked(authApi.login).mockResolvedValueOnce({ status: 204, data: undefined, headers: new Headers() } as never);
			vi.mocked(authApi.getCurrentUser).mockResolvedValueOnce({ status: 200, data: user, headers: new Headers() });

			expect(await registerService(input)).toBe(user);
			expect(authApi.register).toHaveBeenCalledWith(input, { headers: { 'X-XSRF-TOKEN': 'xsrf-123' } });
			expect(authApi.login).toHaveBeenCalledWith(credentials, { headers: { 'X-XSRF-TOKEN': 'xsrf-123' } });
		});

		it('logoutService sends the CSRF header', async () => {
			vi.mocked(authApi.logout).mockResolvedValueOnce({ status: 204, data: undefined, headers: new Headers() } as never);

			await logoutService();

			expect(authApi.logout).toHaveBeenCalledWith({ headers: { 'X-XSRF-TOKEN': 'xsrf-123' } });
		});
	});

	describe('dictionariesService', () => {
		it('fetches cities and service categories arrays', async () => {
			vi.mocked(dictionariesApi.listCities).mockResolvedValueOnce({
				status: 200,
				data: { data: [{ id: 1, name: 'Warszawa', districts: [] }] },
				headers: new Headers(),
			});
			vi.mocked(dictionariesApi.listServiceCategories).mockResolvedValueOnce({
				status: 200,
				data: { data: [{ id: 1, name: 'Hydraulik' }] },
				headers: new Headers(),
			});

			expect(await fetchCities()).toEqual([{ id: 1, name: 'Warszawa', districts: [] }]);
			expect(await fetchServiceCategories()).toEqual([{ id: 1, name: 'Hydraulik' }]);
		});
	});

	describe('clientRequestsService', () => {
		it('fetches, creates, and cancels service requests with CSRF headers', async () => {
			const mockReq = { id: 10 } as never;
			const mockPage = { number: 1, size: 10, totalElements: 15, totalPages: 2 };
			vi.mocked(serviceRequestsApi.listMyServiceRequests)
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [mockReq] },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [mockReq], page: mockPage },
					headers: new Headers(),
				});
			vi.mocked(serviceRequestsApi.getMyServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: mockReq,
				headers: new Headers(),
			});
			vi.mocked(serviceRequestsApi.createServiceRequest).mockResolvedValueOnce({
				status: 201,
				data: mockReq,
				headers: new Headers(),
			});
			vi.mocked(serviceRequestsApi.cancelMyServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: mockReq,
				headers: new Headers(),
			});

			expect(await fetchMyServiceRequests()).toEqual([mockReq]);
			expect(
				await fetchMyServiceRequestsPage({ status: ['NEW', 'PRICED'], page: 1, size: 10 })
			).toEqual({
				data: [mockReq],
				page: mockPage,
			});
			expect(serviceRequestsApi.listMyServiceRequests).toHaveBeenLastCalledWith({
				status: ['NEW', 'PRICED'],
				page: 1,
				size: 10,
			});
			expect(await fetchMyServiceRequest(10)).toBe(mockReq);
			expect(await submitServiceRequest({ categoryId: 1 } as never)).toBe(mockReq);
			expect(serviceRequestsApi.createServiceRequest).toHaveBeenCalledWith(
				{ categoryId: 1 },
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-123' } }
			);
			expect(await cancelClientServiceRequest(10, { reason: 'Nieaktualne' })).toBe(mockReq);
			expect(serviceRequestsApi.cancelMyServiceRequest).toHaveBeenCalledWith(
				10,
				{ reason: 'Nieaktualne' },
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-123' } }
			);
		});
	});

	describe('offersService', () => {
		it('lists, gets, accepts, and rejects offers with CSRF headers', async () => {
			const mockOffer = { id: 5 } as never;
			vi.mocked(offersApi.listOffersForMyServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: { data: [mockOffer] },
				headers: new Headers(),
			});
			vi.mocked(offersApi.getOfferForMyServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: mockOffer,
				headers: new Headers(),
			});
			vi.mocked(offersApi.acceptOffer).mockResolvedValueOnce({
				status: 200,
				data: mockOffer,
				headers: new Headers(),
			});
			vi.mocked(offersApi.rejectOffer).mockResolvedValueOnce({
				status: 200,
				data: mockOffer,
				headers: new Headers(),
			});

			expect(await fetchOffersForMyRequest(10)).toEqual([mockOffer]);
			expect(await fetchOfferForMyRequest(10, 5)).toBe(mockOffer);
			expect(offersApi.getOfferForMyServiceRequest).toHaveBeenCalledWith(10, 5);
			expect(await acceptClientOffer(10, 5)).toBe(mockOffer);
			expect(offersApi.acceptOffer).toHaveBeenCalledWith(10, 5, {
				headers: { 'X-XSRF-TOKEN': 'xsrf-123' },
			});
			expect(await rejectClientOffer(10, 5)).toBe(mockOffer);
			expect(offersApi.rejectOffer).toHaveBeenCalledWith(10, 5, {
				headers: { 'X-XSRF-TOKEN': 'xsrf-123' },
			});
		});
	});

	describe('assignmentsService', () => {
		it('returns null on 404 for assignment and complaint, rethrows other errors, and submits mutations', async () => {
			const mockAssignment = { id: 7 } as never;
			const mockComplaint = { id: 3 } as never;

			vi.mocked(assignmentsApi.getMyServiceRequestAssignment)
				.mockResolvedValueOnce({
					status: 200,
					data: mockAssignment,
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 404,
					data: { code: 'NOT_FOUND', message: 'Brak' },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 500,
					data: {},
					headers: new Headers(),
				} as never);

			expect(await fetchMyAssignment(10)).toBe(mockAssignment);
			expect(await fetchMyAssignment(10)).toBeNull();
			await expect(fetchMyAssignment(10)).rejects.toThrow(SERVER_CONNECTION_ERROR);

			vi.mocked(complaintsApi.getMyServiceRequestComplaint)
				.mockResolvedValueOnce({
					status: 200,
					data: mockComplaint,
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 404,
					data: { code: 'NOT_FOUND', message: 'Brak' },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 401,
					data: { code: 'UNAUTHORIZED', message: 'Brak dostępu' },
					headers: new Headers(),
				});

			expect(await fetchMyComplaint(10)).toBe(mockComplaint);
			expect(await fetchMyComplaint(10)).toBeNull();
			await expect(fetchMyComplaint(10)).rejects.toThrow('Brak dostępu');

			vi.mocked(assignmentsApi.confirmWorkOnMyServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: mockAssignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.confirmQualityOnMyServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: mockAssignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.cancelMyServiceRequestAssignment).mockResolvedValueOnce({
				status: 200,
				data: mockAssignment,
				headers: new Headers(),
			});

			expect(await submitWorkConfirmation(10, { workDone: true })).toBe(mockAssignment);
			expect(await submitQualityConfirmation(10, { qualityOk: true })).toBe(mockAssignment);
			expect(await cancelClientAssignment(10, { reason: 'Zmiana planów' })).toBe(
				mockAssignment
			);
			expect(assignmentsApi.cancelMyServiceRequestAssignment).toHaveBeenCalledWith(
				10,
				{ reason: 'Zmiana planów' },
				{ headers: { 'X-XSRF-TOKEN': 'xsrf-123' } }
			);
		});
	});

	describe('caregiversService', () => {
		it('lists, gets, creates, updates, and revokes caregiver client links', async () => {
			const mockLink = { id: 1, clientId: 15 } as never;
			vi.mocked(caregiversApi.listMyClients).mockResolvedValue({
				status: 200,
				data: { data: [mockLink] },
				headers: new Headers(),
			});
			vi.mocked(caregiversApi.getMyClient).mockResolvedValueOnce({
				status: 200,
				data: mockLink,
				headers: new Headers(),
			});
			vi.mocked(caregiversApi.requestCaregiverLink).mockResolvedValueOnce({
				status: 201,
				data: mockLink,
				headers: new Headers(),
			});
			vi.mocked(caregiversApi.updateMyClient).mockResolvedValueOnce({
				status: 200,
				data: mockLink,
				headers: new Headers(),
			});
			vi.mocked(caregiversApi.revokeMyClientLink).mockResolvedValueOnce({
				status: 200,
				data: mockLink,
				headers: new Headers(),
			});

			expect(await fetchMyClients()).toEqual([mockLink]);
			expect(caregiversApi.listMyClients).toHaveBeenLastCalledWith(undefined);
			expect(await fetchMyClients('ACTIVE')).toEqual([mockLink]);
			expect(caregiversApi.listMyClients).toHaveBeenLastCalledWith({ status: 'ACTIVE' });

			expect(await fetchMyClient(1)).toBe(mockLink);
			expect(caregiversApi.getMyClient).toHaveBeenCalledWith(1);
			expect(await createCaregiverClient({ firstName: 'Janina' } as never)).toBe(mockLink);
			expect(await updateCaregiverClient(1, { firstName: 'Janina' } as never)).toBe(
				mockLink
			);
			expect(await revokeCaregiverClient(1)).toBe(mockLink);
			expect(caregiversApi.revokeMyClientLink).toHaveBeenCalledWith(1, {
				headers: { 'X-XSRF-TOKEN': 'xsrf-123' },
			});
		});
	});
});
