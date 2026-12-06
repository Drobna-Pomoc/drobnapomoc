import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as csrf from '../src/api/csrf';
import * as contractorsApi from '../src/api/generated/contractors';
import * as complaintsApi from '../src/api/generated/complaints';
import * as serviceRequestsApi from '../src/api/generated/service-requests';
import * as offersApi from '../src/api/generated/offers';
import * as assignmentsApi from '../src/api/generated/assignments';
import * as consentsApi from '../src/api/generated/consents';
import { fetchAdminConsents } from '../src/services/consentsService';
import { fetchConsultantQueueSummary } from '../src/services/consultantService';
import { CONSENT_SOURCES } from '../src/utils/consents';
import {
	approveAdminContractor,
	fetchAdminContractorProfile,
	fetchAdminContractors,
	fetchMyContractorProfile,
	rejectAdminContractor,
	submitMyContractorApplication,
	suspendAdminContractor,
	updateMyContractorSettings,
} from '../src/services/contractorsService';
import {
	closeAdminComplaint,
	fetchAdminComplaint,
	fetchAdminComplaints,
	startAdminComplaintReview,
} from '../src/services/complaintsService';
import {
	cancelAdminServiceRequest,
	fetchAdminServiceRequest,
	fetchAdminServiceRequests,
	fetchOpenServiceRequest,
	fetchOpenServiceRequests,
} from '../src/services/contractorRequestsService';
import {
	acceptAdminOffer,
	fetchAdminOffer,
	fetchAdminServiceRequestOffers,
	fetchMyOffer,
	fetchMyOffers,
	negotiateContractorOffer,
	rejectAdminOffer,
	submitContractorOffer,
	withdrawMyOffer,
} from '../src/services/offersService';
import {
	cancelAdminAssignment,
	cancelContractorAssignment,
	confirmAdminQuality,
	confirmAdminWork,
	fetchAdminAssignment,
	fetchAdminAssignments,
	fetchContractorAssignmentComplaint,
	fetchMyContractorAssignment,
	fetchMyContractorAssignments,
	finishContractorAssignment,
	startContractorAssignment,
} from '../src/services/assignmentsService';
import {
	ACTIVE_ASSIGNMENT_STATUSES,
	CONSULTANT_SUBVIEWS,
	CONTRACTOR_SUBVIEWS,
	HISTORICAL_ASSIGNMENT_STATUSES,
	buildOfferTargetFromListing,
	formatMinorToPlnInput,
	isActiveAssignmentStatus,
	parsePlnToMinor,
	toLocalDateTimePickerValue,
} from '../src/utils/serviceRequests';
import {
	validateContractorApplicationInput,
	validateOfferInput,
} from '../src/utils/validators';

vi.mock('../src/api/generated/contractors', () => ({
	getMyContractorProfile: vi.fn(),
	submitContractorApplication: vi.fn(),
	updateMyContractorProfile: vi.fn(),
	listContractorProfiles: vi.fn(),
	getContractorProfile: vi.fn(),
	approveContractor: vi.fn(),
	rejectContractor: vi.fn(),
	suspendContractor: vi.fn(),
}));

vi.mock('../src/api/generated/complaints', () => ({
	listAllComplaints: vi.fn(),
	getComplaint: vi.fn(),
	startComplaintReview: vi.fn(),
	closeComplaint: vi.fn(),
	getMyAssignmentComplaint: vi.fn(),
	getMyServiceRequestComplaint: vi.fn(),
}));

vi.mock('../src/api/generated/service-requests', () => ({
	listOpenServiceRequests: vi.fn(),
	getOpenServiceRequest: vi.fn(),
	listAllServiceRequests: vi.fn(),
	getServiceRequest: vi.fn(),
	adminCancelServiceRequest: vi.fn(),
	listMyServiceRequests: vi.fn(),
	getMyServiceRequest: vi.fn(),
	createServiceRequest: vi.fn(),
	cancelMyServiceRequest: vi.fn(),
}));

vi.mock('../src/api/generated/offers', () => ({
	listOffersForMyServiceRequest: vi.fn(),
	acceptOffer: vi.fn(),
	rejectOffer: vi.fn(),
	submitOffer: vi.fn(),
	listMyOffers: vi.fn(),
	getMyOffer: vi.fn(),
	withdrawOffer: vi.fn(),
	listOffersForServiceRequest: vi.fn(),
	getOffer: vi.fn(),
	adminAcceptOffer: vi.fn(),
	adminRejectOffer: vi.fn(),
}));

vi.mock('../src/api/generated/assignments', () => ({
	listMyAssignments: vi.fn(),
	getMyAssignment: vi.fn(),
	startMyAssignment: vi.fn(),
	finishMyAssignment: vi.fn(),
	cancelMyAssignment: vi.fn(),
	listAllAssignments: vi.fn(),
	getAssignment: vi.fn(),
	adminConfirmWork: vi.fn(),
	adminConfirmQuality: vi.fn(),
	adminCancelAssignment: vi.fn(),
	getMyServiceRequestAssignment: vi.fn(),
	confirmWorkOnMyServiceRequest: vi.fn(),
	confirmQualityOnMyServiceRequest: vi.fn(),
	cancelMyServiceRequestAssignment: vi.fn(),
}));

vi.mock('../src/api/generated/consents', () => ({
	listAllConsents: vi.fn(),
	getConsentPolicy: vi.fn(),
	listMyConsents: vi.fn(),
}));

describe('Contractor & Admin services, helpers, and validators', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.spyOn(csrf, 'getCsrfToken').mockReturnValue('xsrf-tok');
	});

	describe('PLN helpers & validators', () => {
		it('parses PLN strings to minor units and formats minor units back', () => {
			expect(parsePlnToMinor('120')).toBe(12000);
			expect(parsePlnToMinor('120,50')).toBe(12050);
			expect(parsePlnToMinor('120.5')).toBe(12050);
			expect(parsePlnToMinor('0')).toBeNull();
			expect(parsePlnToMinor('-10')).toBeNull();
			expect(parsePlnToMinor('abc')).toBeNull();

			expect(formatMinorToPlnInput(12000)).toBe('120');
			expect(formatMinorToPlnInput(12050)).toBe('120.50');
		});

		it('formats valid ISO strings to local picker value and handles invalid', () => {
			expect(toLocalDateTimePickerValue('not-a-date')).toBe('');
			const formatted = toLocalDateTimePickerValue('2030-05-15T10:30:00Z');
			expect(formatted).toMatch(/^2030-05-15T\d{2}:30$/);
		});

		it('splits active vs historical assignment statuses and defines contractor subviews', () => {
			for (const status of ACTIVE_ASSIGNMENT_STATUSES) {
				expect(isActiveAssignmentStatus(status)).toBe(true);
			}
			for (const status of HISTORICAL_ASSIGNMENT_STATUSES) {
				expect(isActiveAssignmentStatus(status)).toBe(false);
			}
			expect(CONTRACTOR_SUBVIEWS.map((item) => item.id)).toEqual([
				'servicerequests',
				'offers',
				'assignments',
				'history',
				'profile',
			]);
		});

		it('builds OfferProposalTarget from listing', () => {
			const target = buildOfferTargetFromListing(
				{
					id: 1,
					status: 'PRICED',
					categoryId: 2,
					description: 'Opis',
					districtId: 3,
					estimateMinMinor: 5000,
					estimateMaxMinor: 10000,
					expiresAt: '2030-01-01T10:00:00Z',
					createdAt: '2026-01-01T10:00:00Z',
				},
				'Hydraulika',
				'Lublin, Czechów'
			);
			expect(target).toEqual({
				serviceRequestId: 1,
				categoryName: 'Hydraulika',
				location: 'Lublin, Czechów',
				estimateMinMinor: 5000,
				estimateMaxMinor: 10000,
				preferredFrom: undefined,
				preferredTo: undefined,
				activeOffer: undefined,
				previousOffer: undefined,
			});
		});

		it('validates offer inputs and contractor application inputs', () => {
			expect(
				validateOfferInput({
					pricePln: '0',
					proposedStart: '2030-12-01T10:00',
					estimatedDurationMinutes: '',
					message: '',
				})
			).toMatch(/poprawną cenę/i);

			expect(
				validateOfferInput({
					pricePln: '100',
					proposedStart: '',
					estimatedDurationMinutes: '',
					message: '',
				})
			).toMatch(/wybierz proponowany termin/i);

			expect(
				validateOfferInput({
					pricePln: '100',
					proposedStart: '2020-01-01T10:00',
					estimatedDurationMinutes: '',
					message: '',
				})
			).toMatch(/w przyszłości/i);

			expect(
				validateOfferInput({
					pricePln: '100',
					proposedStart: '2030-12-01T10:00',
					estimatedDurationMinutes: '2000',
					message: '',
				})
			).toMatch(/1 do 1440/i);

			expect(
				validateOfferInput({
					pricePln: '100',
					proposedStart: '2030-12-01T10:00',
					estimatedDurationMinutes: '60',
					message: 'x'.repeat(1001),
				})
			).toMatch(/maksymalnie 1000/i);

			expect(
				validateOfferInput({
					pricePln: '100',
					proposedStart: '2030-12-01T10:00',
					estimatedDurationMinutes: '60',
					message: 'Ok',
				})
			).toBeNull();

			expect(
				validateContractorApplicationInput({ bio: 'x'.repeat(2001), applicationNote: '' })
			).toMatch(/2000/i);
			expect(
				validateContractorApplicationInput({ bio: '', applicationNote: 'y'.repeat(2001) })
			).toMatch(/2000/i);
			expect(
				validateContractorApplicationInput({ bio: 'Bio', applicationNote: 'Note' })
			).toBeNull();
		});
	});

	describe('contractorsService', () => {
		it('handles getMyContractorProfile 404 as null and forwards errors otherwise', async () => {
			vi.mocked(contractorsApi.getMyContractorProfile).mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Brak' },
				headers: new Headers(),
			});
			await expect(fetchMyContractorProfile()).resolves.toBeNull();

			vi.mocked(contractorsApi.getMyContractorProfile).mockResolvedValueOnce({
				status: 401,
				data: { code: 'UNAUTHENTICATED', message: 'Brak sesji' },
				headers: new Headers(),
			});
			await expect(fetchMyContractorProfile()).rejects.toThrow('Brak sesji');
		});

		it('calls all contractor & admin contractor endpoints with CSRF headers', async () => {
			const profile = { accountId: 1, verificationStatus: 'PENDING' } as never;
			const adminProfile = { account: { id: 1 }, verificationStatus: 'APPROVED' } as never;

			vi.mocked(contractorsApi.submitContractorApplication).mockResolvedValueOnce({
				status: 201,
				data: profile,
				headers: new Headers(),
			});
			vi.mocked(contractorsApi.updateMyContractorProfile).mockResolvedValueOnce({
				status: 200,
				data: profile,
				headers: new Headers(),
			});
			vi.mocked(contractorsApi.listContractorProfiles).mockResolvedValueOnce({
				status: 200,
				data: { data: [adminProfile] },
				headers: new Headers(),
			});
			vi.mocked(contractorsApi.getContractorProfile).mockResolvedValueOnce({
				status: 200,
				data: adminProfile,
				headers: new Headers(),
			});
			vi.mocked(contractorsApi.approveContractor).mockResolvedValueOnce({
				status: 200,
				data: adminProfile,
				headers: new Headers(),
			});
			vi.mocked(contractorsApi.rejectContractor).mockResolvedValueOnce({
				status: 200,
				data: adminProfile,
				headers: new Headers(),
			});
			vi.mocked(contractorsApi.suspendContractor).mockResolvedValueOnce({
				status: 200,
				data: adminProfile,
				headers: new Headers(),
			});

			await expect(submitMyContractorApplication({ bio: 'Hi' })).resolves.toEqual(profile);
			await expect(
				updateMyContractorSettings({ categoryIds: [1], districtIds: [2] })
			).resolves.toEqual(profile);
			await expect(fetchAdminContractors({ status: 'PENDING' })).resolves.toEqual({
				data: [adminProfile],
			});
			await expect(fetchAdminContractorProfile(1)).resolves.toEqual(adminProfile);
			await expect(approveAdminContractor(1)).resolves.toEqual(adminProfile);
			await expect(rejectAdminContractor(1, { reason: 'Brak' })).resolves.toEqual(
				adminProfile
			);
			await expect(suspendAdminContractor(1)).resolves.toEqual(adminProfile);
		});
	});

	describe('offersService & contractorRequestsService & assignmentsService & complaintsService', () => {
		it('executes contractor & admin offer operations including negotiateContractorOffer', async () => {
			const offer = { id: 10, serviceRequestId: 5, status: 'SUBMITTED' } as never;
			const withdrawn = { id: 9, serviceRequestId: 5, status: 'WITHDRAWN' } as never;

			vi.mocked(offersApi.withdrawOffer).mockResolvedValueOnce({
				status: 200,
				data: withdrawn,
				headers: new Headers(),
			});
			vi.mocked(offersApi.submitOffer).mockResolvedValueOnce({
				status: 201,
				data: offer,
				headers: new Headers(),
			});
			vi.mocked(offersApi.listMyOffers).mockResolvedValueOnce({
				status: 200,
				data: { data: [offer] },
				headers: new Headers(),
			});
			vi.mocked(offersApi.getMyOffer).mockResolvedValueOnce({
				status: 200,
				data: offer,
				headers: new Headers(),
			});
			vi.mocked(offersApi.listOffersForServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: { data: [offer] },
				headers: new Headers(),
			});
			vi.mocked(offersApi.getOffer).mockResolvedValueOnce({
				status: 200,
				data: offer,
				headers: new Headers(),
			});
			vi.mocked(offersApi.adminAcceptOffer).mockResolvedValueOnce({
				status: 200,
				data: offer,
				headers: new Headers(),
			});
			vi.mocked(offersApi.adminRejectOffer).mockResolvedValueOnce({
				status: 200,
				data: offer,
				headers: new Headers(),
			});

			const negResult = await negotiateContractorOffer(5, 9, {
				priceMinor: 10000,
				proposedStart: '2030-12-01T10:00:00Z',
			});
			expect(negResult).toEqual({ withdrawnOffer: withdrawn, newOffer: offer });

			await expect(fetchMyOffers()).resolves.toEqual({ data: [offer] });
			await expect(fetchMyOffer(10)).resolves.toEqual(offer);
			await expect(fetchAdminServiceRequestOffers(5)).resolves.toEqual([offer]);
			await expect(fetchAdminOffer(10)).resolves.toEqual(offer);
			await expect(acceptAdminOffer(5, 10)).resolves.toEqual(offer);
			await expect(rejectAdminOffer(5, 10)).resolves.toEqual(offer);

			vi.mocked(offersApi.submitOffer).mockResolvedValueOnce({
				status: 201,
				data: offer,
				headers: new Headers(),
			});
			await expect(
				submitContractorOffer(5, { priceMinor: 10000, proposedStart: '2030-12-01T10:00:00Z' })
			).resolves.toEqual(offer);

			vi.mocked(offersApi.withdrawOffer).mockResolvedValueOnce({
				status: 200,
				data: withdrawn,
				headers: new Headers(),
			});
			await expect(withdrawMyOffer(9)).resolves.toEqual(withdrawn);
		});

		it('executes contractor & admin service request, assignment, and complaint services', async () => {
			const listing = { id: 1 } as never;
			const req = { id: 1 } as never;
			const assignment = { id: 2 } as never;
			const complaint = { id: 3 } as never;

			vi.mocked(serviceRequestsApi.listOpenServiceRequests).mockResolvedValueOnce({
				status: 200,
				data: { data: [listing] },
				headers: new Headers(),
			});
			vi.mocked(serviceRequestsApi.getOpenServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: listing,
				headers: new Headers(),
			});
			vi.mocked(serviceRequestsApi.listAllServiceRequests).mockResolvedValueOnce({
				status: 200,
				data: { data: [req] },
				headers: new Headers(),
			});
			vi.mocked(serviceRequestsApi.getServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: req,
				headers: new Headers(),
			});
			vi.mocked(serviceRequestsApi.adminCancelServiceRequest).mockResolvedValueOnce({
				status: 200,
				data: req,
				headers: new Headers(),
			});

			await expect(fetchOpenServiceRequests()).resolves.toEqual({ data: [listing] });
			await expect(fetchOpenServiceRequest(1)).resolves.toEqual(listing);
			await expect(fetchAdminServiceRequests()).resolves.toEqual({ data: [req] });
			await expect(fetchAdminServiceRequest(1)).resolves.toEqual(req);
			await expect(cancelAdminServiceRequest(1, { reason: 'Powód' })).resolves.toEqual(req);

			vi.mocked(assignmentsApi.listMyAssignments).mockResolvedValueOnce({
				status: 200,
				data: { data: [assignment] },
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.getMyAssignment).mockResolvedValueOnce({
				status: 200,
				data: assignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.startMyAssignment).mockResolvedValueOnce({
				status: 200,
				data: assignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.finishMyAssignment).mockResolvedValueOnce({
				status: 200,
				data: assignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.cancelMyAssignment).mockResolvedValueOnce({
				status: 200,
				data: assignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.listAllAssignments).mockResolvedValueOnce({
				status: 200,
				data: { data: [assignment] },
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.getAssignment).mockResolvedValueOnce({
				status: 200,
				data: assignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.adminConfirmWork).mockResolvedValueOnce({
				status: 200,
				data: assignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.adminConfirmQuality).mockResolvedValueOnce({
				status: 200,
				data: assignment,
				headers: new Headers(),
			});
			vi.mocked(assignmentsApi.adminCancelAssignment).mockResolvedValueOnce({
				status: 200,
				data: assignment,
				headers: new Headers(),
			});

			await expect(fetchMyContractorAssignments()).resolves.toEqual({ data: [assignment] });
			await expect(fetchMyContractorAssignment(2)).resolves.toEqual(assignment);
			await expect(startContractorAssignment(2)).resolves.toEqual(assignment);
			await expect(finishContractorAssignment(2)).resolves.toEqual(assignment);
			await expect(cancelContractorAssignment(2, { reason: 'Choroba' })).resolves.toEqual(
				assignment
			);
			await expect(fetchAdminAssignments()).resolves.toEqual({ data: [assignment] });
			await expect(fetchAdminAssignment(2)).resolves.toEqual(assignment);
			await expect(confirmAdminWork(2, { workDone: true })).resolves.toEqual(assignment);
			await expect(confirmAdminQuality(2, { qualityOk: true })).resolves.toEqual(assignment);
			await expect(cancelAdminAssignment(2, { reason: 'Anulacja' })).resolves.toEqual(
				assignment
			);

			vi.mocked(complaintsApi.getMyAssignmentComplaint).mockResolvedValueOnce({
				status: 404,
				data: { code: 'NOT_FOUND', message: 'Brak' },
				headers: new Headers(),
			});
			await expect(fetchContractorAssignmentComplaint(2)).resolves.toBeNull();

			vi.mocked(complaintsApi.getMyAssignmentComplaint).mockResolvedValueOnce({
				status: 200,
				data: complaint,
				headers: new Headers(),
			});
			await expect(fetchContractorAssignmentComplaint(2)).resolves.toEqual(complaint);

			vi.mocked(complaintsApi.listAllComplaints).mockResolvedValueOnce({
				status: 200,
				data: { data: [complaint] },
				headers: new Headers(),
			});
			vi.mocked(complaintsApi.getComplaint).mockResolvedValueOnce({
				status: 200,
				data: complaint,
				headers: new Headers(),
			});
			vi.mocked(complaintsApi.startComplaintReview).mockResolvedValueOnce({
				status: 200,
				data: complaint,
				headers: new Headers(),
			});
			vi.mocked(complaintsApi.closeComplaint).mockResolvedValueOnce({
				status: 200,
				data: complaint,
				headers: new Headers(),
			});

			await expect(fetchAdminComplaints()).resolves.toEqual({ data: [complaint] });
			await expect(fetchAdminComplaint(3)).resolves.toEqual(complaint);
			await expect(startAdminComplaintReview(3)).resolves.toEqual(complaint);
			await expect(
				closeAdminComplaint(3, { decision: 'UPHELD', decisionNote: 'OK' })
			).resolves.toEqual(complaint);
		});

		it('fetches admin consents and aggregates consultant queue summary', async () => {
			const consent = { id: 101, type: 'DATA_PROCESSING', source: 'PHONE' } as never;
			vi.mocked(consentsApi.listAllConsents).mockResolvedValueOnce({
				status: 200,
				data: {
					data: [consent],
					page: { number: 0, size: 10, totalElements: 1, totalPages: 1 },
				},
				headers: new Headers(),
			});

			await expect(fetchAdminConsents({ clientId: 15, page: 0, size: 10 })).resolves.toEqual({
				data: [consent],
				page: { number: 0, size: 10, totalElements: 1, totalPages: 1 },
			});
			expect(CONSENT_SOURCES).toEqual([
				'ACCOUNT_REGISTRATION',
				'WEB_FORM',
				'MOBILE_APP',
				'PHONE',
			]);
			expect(CONSULTANT_SUBVIEWS.map((item) => item.id)).toEqual([
				'overview',
				'servicerequests',
				'new-request',
				'offers',
				'assignments',
				'complaints',
				'contractors',
				'consents',
			]);

			const req = { id: 10 } as never;
			const assignment = { id: 20 } as never;
			const complaint = { id: 30 } as never;
			const contractor = { account: { id: 40 } } as never;

			vi.mocked(serviceRequestsApi.listAllServiceRequests)
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [req], page: { number: 0, size: 1, totalElements: 7, totalPages: 7 } },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [req] },
					headers: new Headers(),
				});
			vi.mocked(assignmentsApi.listAllAssignments)
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [assignment], page: { number: 0, size: 5, totalElements: 2, totalPages: 1 } },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [], page: { number: 0, size: 1, totalElements: 3, totalPages: 3 } },
					headers: new Headers(),
				});
			vi.mocked(complaintsApi.listAllComplaints)
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [complaint], page: { number: 0, size: 5, totalElements: 4, totalPages: 1 } },
					headers: new Headers(),
				})
				.mockResolvedValueOnce({
					status: 200,
					data: { data: [], page: { number: 0, size: 1, totalElements: 5, totalPages: 5 } },
					headers: new Headers(),
				});
			vi.mocked(contractorsApi.listContractorProfiles).mockResolvedValueOnce({
				status: 200,
				data: { data: [contractor], page: { number: 0, size: 5, totalElements: 6, totalPages: 2 } },
				headers: new Headers(),
			});

			const summary = await fetchConsultantQueueSummary();
			expect(summary).toEqual({
				openRequestsCount: 7,
				underReviewRequestsCount: 1,
				underReviewAssignmentsCount: 2,
				awaitingQualityAssignmentsCount: 3,
				openComplaintsCount: 4,
				inReviewComplaintsCount: 5,
				pendingContractorsCount: 6,
				urgentRequests: [req],
				urgentAssignments: [assignment],
				openComplaints: [complaint],
				pendingContractors: [contractor],
			});
		});
	});
});
