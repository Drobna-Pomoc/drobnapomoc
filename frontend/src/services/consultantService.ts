import type { Assignment } from '../api/generated/assignments-model';
import type { Complaint } from '../api/generated/complaints-model';
import type { AdminContractorProfile } from '../api/generated/contractors-model';
import type { ServiceRequest } from '../api/generated/service-requests-model';
import { fetchAdminAssignments } from './assignmentsService';
import { fetchAdminComplaints } from './complaintsService';
import { fetchAdminServiceRequests } from './contractorRequestsService';
import { fetchAdminContractors } from './contractorsService';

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
		fetchAdminServiceRequests({ status: ['NEW', 'PRICED'], page: 0, size: 1 }),
		fetchAdminServiceRequests({ status: ['UNDER_REVIEW'], page: 0, size: 5 }),
		fetchAdminAssignments({ status: 'UNDER_REVIEW', page: 0, size: 5 }),
		fetchAdminAssignments({ status: 'WORK_CONFIRMED', page: 0, size: 1 }),
		fetchAdminComplaints({ status: 'OPEN', page: 0, size: 5 }),
		fetchAdminComplaints({ status: 'IN_REVIEW', page: 0, size: 1 }),
		fetchAdminContractors({ status: 'PENDING', page: 0, size: 5 }),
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
