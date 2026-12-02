import { fetchListOpenServiceRequests } from "../services/serviceRequestService";
import { useAsyncData } from "./useAsyncData";

export function useListOpenServiceRequests() {
    const { data: listingList, isLoading, error, forceReload } = useAsyncData(fetchListOpenServiceRequests)
    return { listingList , isLoading, error, forceReload }
}