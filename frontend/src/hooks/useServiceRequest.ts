import { fetchListOpenServiceRequests } from "../services/serviceRequestService";
import { useAsyncData } from "./useAsyncData";

export function useListOpenServiceRequests() {
    const { data: listingList, isLoading, error, refetch } = useAsyncData(fetchListOpenServiceRequests)
    return { listingList , isLoading, error, refetch }
}