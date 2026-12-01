import { useState, useEffect } from "react";
import { fetchListOpenServiceRequests } from "../services/serviceRequestService";
import type { ServiceRequestListingList } from "../api/generated/service-requests-model";

export function useServiceRequest() {
    const [listingList, setListingList] = useState<ServiceRequestListingList | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        void fetchListOpenServiceRequests()
            .then(setListingList)
            .finally(() => setIsLoading(false));
    }, []);

    return { listingList, isLoading }
}