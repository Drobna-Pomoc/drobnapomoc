import { useListOpenServiceRequests } from "../../hooks/useServiceRequest";
import { useListCities } from "../../hooks/useDictionaries";
import { useMemo } from "react";
import ServiceRequestCard from "../cards/ServiceRequestCard";
import { useListMyAssignments } from "../../hooks/useAssignments";
import DashboardPlaceholder from "../panels/DashboardPlaceholder";
import { useListMyOffers } from "../../hooks/useOffer";
import AssignmentCard from "../cards/AssignmentCard";
import OfferCard from "../cards/OfferCard";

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

    return (
        <ul>
            {
                display === 1
                ? myAssignmentsList.length === 0
                ? <DashboardPlaceholder message={'Tutaj wkrótce pojawią się Twoje zlecenia'} />
                : myAssignmentsList.map((request) => (
                    <AssignmentCard key={request.id} request={request} />
                ))
                : display === 2
                ? myOffers.length === 0
                ? <DashboardPlaceholder message={'Tutaj wkrótce pojawią się złożone przez Ciebie oferty'} />
                :
                myOffers.map((request) => (
                    <OfferCard key={request.id} request={request}/>
                ))
                : display === 3
                ? listingOpenServiceRequestList.length === 0
                ? <DashboardPlaceholder message={'Tutaj wkrótce pojawią się dostępne zlecenia w Twojej okolic'} />
                :listingOpenServiceRequestList.map((request) => (
                    <ServiceRequestCard key={request.id} request={request} district={districts.get(request.districtId)} />
                ))
                : 'Nieznany błąd'
            }
        </ul>
    )
}

export default ContractorPanelContent;