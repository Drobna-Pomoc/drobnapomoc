import { useListOpenServiceRequests } from "../../hooks/useServiceRequest";
import { useListCities } from "../../hooks/useDictionaries";
import { useMemo } from "react";
import ServiceRequestCard from "../cards/ServiceRequestCard";
import { useListMyAssignments } from "../../hooks/useAssignments";
import DashboardPlaceholder from "../panels/DashboardPlaceholder";
import { useListMyOffers } from "../../hooks/useOffer";

interface ContractorPanelContentProps {
    display: number;
}


const ContractorPanelContent = ({ display }: ContractorPanelContentProps) => {
    const { listingList, isLoading: isLoadingListOpenServiceRequests } = useListOpenServiceRequests();
    const { cities, isLoading: isLoadingListCities } = useListCities();
    const { apiMyAssignmentsList, isLoading: isLoadingListMyAssignments } = useListMyAssignments();
    const { apiMyOffers, isLoading: isLoadingMyOffers } = useListMyOffers();

    const districts = useMemo(() => {
        const citiesList = cities?.data ?? [];
        return new Map(
            citiesList
                .flatMap((city) => city.districts)
                .map((district) => [district.id, district])
            )
        }, [cities?.data]
    )

    const listingOpenServiceRequestList = listingList?.data ?? [];
    const myAssignmentsList = apiMyAssignmentsList?.data ?? [];
    const myOffers = apiMyOffers?.data ?? [];

    if (isLoadingListOpenServiceRequests || isLoadingListCities || isLoadingListMyAssignments || isLoadingMyOffers) {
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
        <>
            {
                display === 1 &&
                <ul>
                    {myAssignmentsList.map((request) => (
                        <>{request.id}</>
                    ))}
                </ul>

            }
            {
                display === 2 &&
                <ul>
                    {myOffers.map((request) => (
                        <>{request.id}</>
                    ))}
                </ul>
            }
            {
                display === 3 &&
                <ul>
                    {listingOpenServiceRequestList.map((request) => (
                        <ServiceRequestCard key={request.id} request={request} district={districts.get(request.districtId)} />
                    ))}
                </ul>

            }
        </>
    )
}

export default ContractorPanelContent;