import type { ServiceRequestListingList } from "../api/generated/service-requests-model";
import { listOpenServiceRequests } from "../api/generated/service-requests";
import { handleApi } from "./apiGateway";

export async function fetchListOpenServiceRequests(): Promise<ServiceRequestListingList | null> {
    return handleApi(listOpenServiceRequests, { successStatuses: [200] })
}