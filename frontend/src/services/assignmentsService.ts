import {
    getMyServiceRequestAssignment,
    // confirmWorkOnMyServiceRequest,
    // confirmQualityOnMyServiceRequest,
    // cancelMyAssignment,
    listMyAssignments,
    // getMyAssignment,
    // startMyAssignment,
    // finishMyAssignment,
    // listAllAssignments,
    // getAssignment,
    // adminConfirmQuality,
    // adminCancelAssignment,
    // getLinkAssignment,
    // confirmWorkThroughLink,
    // confirmQualityThroughLink
} from "../api/generated/assignments";

import type {
    Assignment,
    AssignmentList
} from "../api/generated/assignments-model";
import { handleApi } from "./apiGateway";

export async function fetchMyServiceRequestAssignment(serviceRequestId: number): Promise<Assignment | null> {
    return handleApi(() => getMyServiceRequestAssignment(serviceRequestId), { successStatuses: [200] })
}

export async function fetchListMyAssignments(): Promise<AssignmentList | null> {
    return handleApi(() => listMyAssignments(), { successStatuses: [200] });
}