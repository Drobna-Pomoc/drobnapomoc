import DashboardPlaceholder from "./DashboardPlaceholder";
import { useListOpenServiceRequests } from "../../hooks/useServiceRequest";
import { useListCities } from "../../hooks/useDictionaries";
import ServiceRequestCard from "../cards/ServiceRequestCard";
import { useMemo } from "react";

interface ContractorPanelProps {
    hasContractorRole: boolean;
}

const ContractorPanel = ({ hasContractorRole }: ContractorPanelProps) => {
    const { listingList, isLoading: isLoadingListOpenServiceRequests } = useListOpenServiceRequests();
    const { cities, isLoading: isLoadingListCities } = useListCities();

    const listingOpenServiceRequestList = listingList?.data ?? [];

    const districts = useMemo(() => {
        const citiesList = cities?.data ?? [];
        return new Map(
            citiesList
                .flatMap((city) => city.districts)
                .map((district) => [district.id, district])
            )
        }, [cities?.data]
    )

    if (!hasContractorRole) {
        return (
            <DashboardPlaceholder message={
                'Twoje konto nie posiada jeszcze roli wykonawcy. Tutaj wkrótce będziesz mógł złożyć wniosek o dołączenie do grona naszych specjalistów.'
            } />
        )
    }

    if (isLoadingListOpenServiceRequests || isLoadingListCities) {
        return (
            <DashboardPlaceholder message='Ładowanie danych...'/>
        )
    }

    if (listingOpenServiceRequestList.length === 0) {
        return (
            <DashboardPlaceholder message={
                'Tutaj wkrótce pojawią się dostępne zlecenia w Twojej okolic'
            } />
        )
    }

    return (
        <ul>
            {listingOpenServiceRequestList.map((request) => (
                <ServiceRequestCard key={request.id} request={request} district={districts.get(request.districtId)} />
            ))}
        </ul>
    )
}

export default ContractorPanel