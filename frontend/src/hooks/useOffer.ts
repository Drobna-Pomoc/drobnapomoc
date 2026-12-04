import { fetchListMyOffers } from "../services/offerService";
import { useAsyncData } from "./useAsyncData";

export function useListMyOffers() {
    const { data: apiMyOffers, isLoading, error, forceReload } = useAsyncData(fetchListMyOffers)
    return { apiMyOffers, isLoading, error, forceReload };
}