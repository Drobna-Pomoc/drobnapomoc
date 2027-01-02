import { useQuery } from '@tanstack/react-query';
import { listAllAssignments } from '@/api/generated/assignments';
import type { Assignment, AssignmentList } from '@/api/generated/assignments-model';
import { listAllComplaints } from '@/api/generated/complaints';
import type { Complaint, ComplaintList } from '@/api/generated/complaints-model';
import { listContractorProfiles } from '@/api/generated/contractors';
import type {
	AdminContractorProfile,
	AdminContractorProfileList,
} from '@/api/generated/contractors-model';
import { listAllServiceRequests } from '@/api/generated/service-requests';
import type {
	ServiceRequest,
	ServiceRequestList,
} from '@/api/generated/service-requests-model';
import { unwrapApiResponse } from '@/lib/api-client';

export interface ConsultantQueueSummary {
	openRequestsCount: number;
	underReviewRequestsCount: number;
	underReviewAssignmentsCount: number;
	awaitingQualityAssignmentsCount: number;
	openComplaintsCount: number;
	inReviewComplaintsCount: number;
	pendingContractorsCount: number;
	urgentRequests: ServiceRequest[];
	urgentAssignments: Assignment[];
	openComplaints: Complaint[];
	pendingContractors: AdminContractorProfile[];
}

export const consultantKeys = {
	all: ['consultant'] as const,
	queueSummary: () => [...consultantKeys.all, 'queue-summary'] as const,
};

function getTotalCount(list: { data: unknown[]; page?: { totalElements: number } }): number {
	return list.page?.totalElements ?? list.data.length;
}

export async function fetchConsultantQueueSummary(): Promise<ConsultantQueueSummary> {
	const [
		openRequests,
		underReviewRequests,
		underReviewAssignments,
		awaitingQualityAssignments,
		openComplaints,
		inReviewComplaints,
		pendingContractors,
	] = await Promise.all([
		unwrapApiResponse<ServiceRequestList>(
			() => listAllServiceRequests({ status: ['NEW', 'PRICED'], page: 0, size: 1 }),
			{ fallbackError: 'Nie udało się pobrać listy zgłoszeń. Spróbuj ponownie.' }
		),
		unwrapApiResponse<ServiceRequestList>(
			() => listAllServiceRequests({ status: ['UNDER_REVIEW'], page: 0, size: 5 }),
			{ fallbackError: 'Nie udało się pobrać listy zgłoszeń. Spróbuj ponownie.' }
		),
		unwrapApiResponse<AssignmentList>(
			() => listAllAssignments({ status: 'UNDER_REVIEW', page: 0, size: 5 }),
			{ fallbackError: 'Nie udało się pobrać listy realizacji. Spróbuj ponownie.' }
		),
		unwrapApiResponse<AssignmentList>(
			() => listAllAssignments({ status: 'WORK_CONFIRMED', page: 0, size: 1 }),
			{ fallbackError: 'Nie udało się pobrać listy realizacji. Spróbuj ponownie.' }
		),
		unwrapApiResponse<ComplaintList>(
			() => listAllComplaints({ status: 'OPEN', page: 0, size: 5 }),
			{ fallbackError: 'Nie udało się pobrać listy reklamacji. Spróbuj ponownie.' }
		),
		unwrapApiResponse<ComplaintList>(
			() => listAllComplaints({ status: 'IN_REVIEW', page: 0, size: 1 }),
			{ fallbackError: 'Nie udało się pobrać listy reklamacji. Spróbuj ponownie.' }
		),
		unwrapApiResponse<AdminContractorProfileList>(
			() => listContractorProfiles({ status: 'PENDING', page: 0, size: 5 }),
			{ fallbackError: 'Nie udało się pobrać listy wykonawców. Spróbuj ponownie.' }
		),
	]);

	return {
		openRequestsCount: getTotalCount(openRequests),
		underReviewRequestsCount: getTotalCount(underReviewRequests),
		underReviewAssignmentsCount: getTotalCount(underReviewAssignments),
		awaitingQualityAssignmentsCount: getTotalCount(awaitingQualityAssignments),
		openComplaintsCount: getTotalCount(openComplaints),
		inReviewComplaintsCount: getTotalCount(inReviewComplaints),
		pendingContractorsCount: getTotalCount(pendingContractors),
		urgentRequests: underReviewRequests.data,
		urgentAssignments: underReviewAssignments.data,
		openComplaints: openComplaints.data,
		pendingContractors: pendingContractors.data,
	};
}

export function useConsultantQueueSummary() {
	return useQuery({
		queryKey: consultantKeys.queueSummary(),
		queryFn: fetchConsultantQueueSummary,
	});
}
