import type { ServiceRequestListingList } from "../api/generated/service-requests-model";
import { listOpenServiceRequests } from "../api/generated/service-requests";

export async function fetchListOpenServiceRequests(): Promise<ServiceRequestListingList | null> {
    try {
        const response = await listOpenServiceRequests();
        return response.status === 200 ? response.data : null;
    } catch {
        return null;
    }
}